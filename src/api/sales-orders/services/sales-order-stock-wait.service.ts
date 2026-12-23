import { Injectable, Logger } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { Cron } from '@nestjs/schedule';
import { DataSource } from 'typeorm';
import {
  BackgroundProcessLogService,
  BackgroundProcessTrigger,
} from '../../background-processes/background-process-log.service';
import { ControlDeskSettingsService } from '../../realtime/control-desk-settings.service';
import { SalesOrderCreationSettingsService } from './sales-order-creation-settings.service';
import { SalesOrderService } from './sales-order.service';

export const STOCK_WAITING_ORDERS_PROCESS = 'stock_waiting_orders';

/** Con reposición abierta solo se espera lo que falta entregar; sin ella, la línea completa. */
const REDELIVERY_JOIN_SQL = `LEFT JOIN sales_order_redeliveries rd ON rd.sales_order_id = d.sales_order_id AND rd.status = 'open'
        LEFT JOIN sales_order_redelivery_lines rl ON rl.redelivery_id = rd.id AND rl.sales_order_detail_id = d.id`;
const NEEDED_BASE_SQL = `IF(rd.id IS NULL, d.quantity_base_uom, COALESCE(rl.quantity_base, 0))`;
/** Orden por faltante o con una reposición pendiente. */
const FOLLOW_UP_ORDER_SQL = `(so.backorder_of_id IS NOT NULL OR EXISTS (
        SELECT 1 FROM sales_order_redeliveries ro WHERE ro.sales_order_id = so.id AND ro.status = 'open'))`;

export interface StockWaitRunOptions {
  trigger: BackgroundProcessTrigger;
  /** Usuario que disparó (recepción, botón). En el cron se usa quien creó cada orden. */
  userId?: string | null;
  /** Solo órdenes que piden estos productos (lo que acaba de entrar o liberarse). */
  productIds?: string[];
  /** Documento que lo disparó, p. ej. «OC-45» o «OV-120 cancelada». */
  sourceLabel?: string | null;
}

export interface StockWaitRunResult {
  enabled: boolean;
  checked: number;
  held_orders: number;
  reserved: string[];
}

interface WaitingOrderRow {
  id: string;
  folio: string;
  created_by: string | null;
}

/**
 * Proceso en segundo plano «Surtir órdenes en espera».
 * Las órdenes que se crearon sin stock completo quedan «Creada». Cuando entra inventario (recepción,
 * ajuste, traspaso, cancelación de otra orden) se aparta para ellas en orden: fecha de entrega más
 * próxima y luego la más antigua. Si ya alcanza todo, pasa a «Reservada» y entra a Mesa de Control.
 * Cada apartado queda en la bitácora (background_process_logs).
 */
@Injectable()
export class SalesOrderStockWaitService {
  private readonly logger = new Logger(SalesOrderStockWaitService.name);
  private readonly running = new Set<string>();
  private readonly lastRun = new Map<string, Date>();

  constructor(
    private readonly dataSource: DataSource,
    private readonly moduleRef: ModuleRef,
    private readonly creationSettings: SalesOrderCreationSettingsService,
    private readonly logs: BackgroundProcessLogService,
  ) {}

  /** Activo si la organización permite órdenes sin stock o tiene «Faltantes en otra orden». */
  async policy(tenantId: string): Promise<{ allowOutOfStock: boolean; backorders: boolean }> {
    const allowOutOfStock = await this.creationSettings.isOutOfStockAllowed(tenantId);
    let backorders = false;
    try {
      const settings = this.moduleRef.get(ControlDeskSettingsService, { strict: false });
      const values = await settings.get(tenantId);
      backorders = !!values.backorder_on_shortage || !!values.redelivery_on_return;
    } catch {
      backorders = false;
    }
    return { allowOutOfStock, backorders };
  }

  lastRunAt(tenantId: string): Date | null {
    return this.lastRun.get(tenantId) ?? null;
  }

  /** Cuántas órdenes esperan inventario ahora mismo. */
  async waitingCount(tenantId: string): Promise<number> {
    const policy = await this.policy(tenantId);
    if (!policy.allowOutOfStock && !policy.backorders) return 0;
    const rows: { total: string }[] = await this.dataSource.query(
      `SELECT COUNT(*) AS total FROM inv_s_sales_orders so
        WHERE so.tenant_id = ? AND so.general_status = 'Creada' AND so.requires_selection_assembly = 1
          ${policy.allowOutOfStock ? '' : `AND ${FOLLOW_UP_ORDER_SQL}`}
          AND ${this.shortageSql(false)}`,
      [tenantId],
    );
    return Number(rows[0]?.total ?? 0);
  }

  /** Revisa las órdenes en espera y les aparta lo que ya haya. No lanza: lo que falle queda en bitácora. */
  async run(tenantId: string, options: StockWaitRunOptions): Promise<StockWaitRunResult> {
    const policy = await this.policy(tenantId);
    const empty = { enabled: policy.allowOutOfStock || policy.backorders, checked: 0, held_orders: 0, reserved: [] };
    if (!empty.enabled) return empty;
    if (this.running.has(tenantId)) return empty;
    this.running.add(tenantId);
    try {
      return await this.process(tenantId, policy.allowOutOfStock, options);
    } finally {
      this.running.delete(tenantId);
      this.lastRun.set(tenantId, new Date());
    }
  }

  /** Cada 10 minutos: cubre entradas que no avisan (ajustes, traspasos, importaciones). */
  @Cron('0 */10 * * * *')
  async sweep(): Promise<void> {
    let tenants: { tenant_id: string }[] = [];
    try {
      tenants = await this.dataSource.query(
        `SELECT tenant_id FROM sales_order_creation_settings WHERE allow_out_of_stock = 1
         UNION SELECT tenant_id FROM sales_order_redeliveries WHERE status = 'open'`,
      );
    } catch {
      return;
    }
    for (const { tenant_id } of tenants) {
      await this.run(tenant_id, { trigger: 'cron' }).catch((error) =>
        this.logger.warn(`Órdenes en espera (${tenant_id}): ${(error as Error).message}`),
      );
    }
  }

  /** Orden nueva que no alcanzó stock: anota qué le falta («espera 3 kg de Durazno»). */
  async logWaiting(tenantId: string, userId: string, order: { id: string; folio: string }): Promise<void> {
    const policy = await this.policy(tenantId);
    if (!policy.allowOutOfStock && !policy.backorders) return;
    const rows: { product_id: string; name: string; needed: string; held: string; uom: string | null }[] =
      await this.dataSource.query(
        `SELECT d.product_id, p.name, ${NEEDED_BASE_SQL} AS needed,
                COALESCE((SELECT SUM(a.quantity_allocated) FROM inv_s_sales_order_batch_allocations a
                           WHERE a.sales_order_detail_id = d.id AND a.delivered_at IS NULL), 0) AS held,
                u.name AS uom
           FROM inv_s_sales_order_details d
           JOIN products p ON p.id = d.product_id AND p.item_kind = 'goods'
           LEFT JOIN uom_catalog u ON u.id = d.base_uom_id
           ${REDELIVERY_JOIN_SQL}
          WHERE d.sales_order_id = ?`,
        [order.id],
      );
    for (const row of rows) {
      const missing = parseFloat((Number(row.needed) - Number(row.held)).toFixed(3));
      if (missing <= 0.0005) continue;
      const uom = row.uom ? String(row.uom).toLowerCase() : null;
      await this.logs.log({
        tenantId,
        processCode: STOCK_WAITING_ORDERS_PROCESS,
        event: 'waiting',
        trigger: 'create',
        salesOrderId: order.id,
        salesOrderFolio: order.folio,
        productId: row.product_id,
        productName: row.name,
        quantity: missing,
        uom,
        userId,
        message: `${order.folio} se creó sin stock completo: espera ${this.qty(missing)}${uom ? ' ' + uom : ''} de ${row.name}.`,
      });
    }
  }

  /** Se canceló una orden que tenía mercancía apartada: se registra y se ofrece a las que esperan. */
  async afterRelease(
    tenantId: string,
    userId: string,
    order: { id: string; folio: string },
    released: { product_id: string; quantity: number; base_uom_id?: string | null }[],
  ): Promise<void> {
    const policy = await this.policy(tenantId);
    if (!policy.allowOutOfStock && !policy.backorders) return;
    const items = released.filter((row) => row.quantity > 0.0005);
    if (!items.length) return;
    const names = await this.productNames(items.map((row) => row.product_id));
    const uoms = await this.uomNames(items.map((row) => row.base_uom_id ?? null));
    for (const item of items) {
      const name = names.get(item.product_id) ?? 'Producto';
      const uom = item.base_uom_id ? uoms.get(item.base_uom_id) ?? null : null;
      await this.logs.log({
        tenantId,
        processCode: STOCK_WAITING_ORDERS_PROCESS,
        event: 'released',
        trigger: 'cancel',
        sourceLabel: `${order.folio} cancelada`,
        salesOrderId: order.id,
        salesOrderFolio: order.folio,
        productId: item.product_id,
        productName: name,
        quantity: item.quantity,
        uom,
        userId,
        message: `Se canceló ${order.folio}: se liberaron ${this.qty(item.quantity)}${uom ? ' ' + uom : ''} de ${name}.`,
      });
    }
    await this.run(tenantId, {
      trigger: 'cancel',
      userId,
      productIds: items.map((row) => row.product_id),
      sourceLabel: `${order.folio} cancelada`,
    });
  }

  private async process(
    tenantId: string,
    allowOutOfStock: boolean,
    options: StockWaitRunOptions,
  ): Promise<StockWaitRunResult> {
    const params: unknown[] = [tenantId];
    let productFilter = '';
    if (options.productIds?.length) {
      productFilter = ` AND d.product_id IN (${options.productIds.map(() => '?').join(', ')})`;
      params.push(...options.productIds);
    }
    const waiting: WaitingOrderRow[] = await this.dataSource.query(
      `SELECT so.id, so.folio, so.created_by FROM inv_s_sales_orders so
        WHERE so.tenant_id = ? AND so.general_status = 'Creada' AND so.requires_selection_assembly = 1
          ${allowOutOfStock ? '' : `AND ${FOLLOW_UP_ORDER_SQL}`}
          AND ${this.shortageSql(true, productFilter)}
        ORDER BY so.expected_delivery_date IS NULL, so.expected_delivery_date ASC, so.created_at ASC
        LIMIT 200`,
      params,
    );
    const result: StockWaitRunResult = { enabled: true, checked: waiting.length, held_orders: 0, reserved: [] };
    if (!waiting.length) return result;

    const salesOrders = this.moduleRef.get(SalesOrderService, { strict: false });
    for (const order of waiting) {
      const userId = options.userId || order.created_by;
      if (!userId) continue;
      try {
        const outcome = await salesOrders.holdCreatedOrder(order.id, tenantId, userId);
        const added = outcome.lines.filter((line) => line.added > 0.0005);
        if (!added.length && !outcome.fully_held) continue;
        result.held_orders += 1;
        const names = await this.productNames(added.map((line) => line.product_id));
        const uoms = await this.uomNames(added.map((line) => line.base_uom_id));
        for (const line of added) {
          const name = names.get(line.product_id) ?? 'Producto';
          const uom = line.base_uom_id ? uoms.get(line.base_uom_id) ?? null : null;
          const missing = parseFloat((line.needed - line.held).toFixed(3));
          const unit = uom ? ' ' + uom : '';
          await this.logs.log({
            tenantId,
            processCode: STOCK_WAITING_ORDERS_PROCESS,
            event: 'hold',
            trigger: options.trigger,
            sourceLabel: options.sourceLabel ?? null,
            salesOrderId: order.id,
            salesOrderFolio: order.folio,
            productId: line.product_id,
            productName: name,
            quantity: line.added,
            uom,
            userId: options.userId ?? null,
            message:
              `Llegó ${name}: se apartaron ${this.qty(line.added)}${unit} para ${order.folio}` +
              (missing > 0.0005 ? ` (aún faltan ${this.qty(missing)}${unit}).` : ' (renglón completo).'),
          });
        }
        if (outcome.fully_held) {
          result.reserved.push(order.folio);
          await this.logs.log({
            tenantId,
            processCode: STOCK_WAITING_ORDERS_PROCESS,
            event: 'reserved',
            trigger: options.trigger,
            sourceLabel: options.sourceLabel ?? null,
            salesOrderId: order.id,
            salesOrderFolio: order.folio,
            userId: options.userId ?? null,
            message: `${order.folio} ya tiene todo: pasó a Reservada y entró a Mesa de Control.`,
          });
        }
      } catch (error) {
        await this.logs.log({
          tenantId,
          processCode: STOCK_WAITING_ORDERS_PROCESS,
          event: 'error',
          trigger: options.trigger,
          sourceLabel: options.sourceLabel ?? null,
          salesOrderId: order.id,
          salesOrderFolio: order.folio,
          userId: options.userId ?? null,
          message: `No se pudo apartar para ${order.folio}: ${(error as Error).message}`,
        });
      }
    }
    if (result.held_orders) {
      await this.logs.log({
        tenantId,
        processCode: STOCK_WAITING_ORDERS_PROCESS,
        event: 'run',
        trigger: options.trigger,
        sourceLabel: options.sourceLabel ?? null,
        userId: options.userId ?? null,
        message:
          `Se revisaron ${result.checked} orden(es) en espera: ${result.held_orders} recibieron mercancía` +
          (result.reserved.length ? `, ${result.reserved.length} ya completas (${result.reserved.slice(0, 6).join(', ')}).` : '.'),
      });
    }
    return result;
  }

  /**
   * La orden tiene algún producto con faltante. Con `withStock`, solo si ese producto ya tiene
   * existencia en su almacén o sucursal (para no abrir transacciones en balde).
   */
  private shortageSql(withStock: boolean, productFilter = ''): string {
    const stock = withStock
      ? `AND EXISTS (
            SELECT 1 FROM inv_s_batches b JOIN warehouses w ON w.id = b.warehouse_id
             WHERE b.tenant_id = so.tenant_id AND b.product_id = d.product_id AND b.available_quantity > 0
               AND (b.uom_id = d.base_uom_id OR d.base_uom_id IS NULL)
               AND ((so.warehouse_id IS NOT NULL AND b.warehouse_id = so.warehouse_id)
                 OR (so.warehouse_id IS NULL AND w.billing_branch_id = so.billing_branch_id)))`
      : '';
    return `EXISTS (
      SELECT 1 FROM inv_s_sales_order_details d
        JOIN products p ON p.id = d.product_id AND p.item_kind = 'goods'
        ${REDELIVERY_JOIN_SQL}
       WHERE d.sales_order_id = so.id ${productFilter}
         AND ${NEEDED_BASE_SQL} > COALESCE((
           SELECT SUM(a.quantity_allocated) FROM inv_s_sales_order_batch_allocations a
            WHERE a.sales_order_detail_id = d.id AND a.delivered_at IS NULL), 0) + 0.0005
         ${stock})`;
  }

  private async productNames(ids: string[]): Promise<Map<string, string>> {
    const unique = Array.from(new Set(ids.filter(Boolean)));
    if (!unique.length) return new Map();
    const rows: { id: string; name: string }[] = await this.dataSource.query(
      `SELECT id, name FROM products WHERE id IN (?)`,
      [unique],
    );
    return new Map(rows.map((row) => [row.id, row.name]));
  }

  private async uomNames(ids: (string | null)[]): Promise<Map<string, string>> {
    const unique = Array.from(new Set(ids.filter((id): id is string => !!id)));
    if (!unique.length) return new Map();
    const rows: { id: string; name: string }[] = await this.dataSource.query(
      `SELECT id, name FROM uom_catalog WHERE id IN (?)`,
      [unique],
    );
    return new Map(rows.map((row) => [row.id, String(row.name).toLowerCase()]));
  }

  private qty(value: number): string {
    return new Intl.NumberFormat('es-MX', { maximumFractionDigits: 3 }).format(value);
  }
}
