import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, In, IsNull } from 'typeorm';
import { ControlDeskJob } from '../../../entities/control-desk/control-desk-job.entity';
import { ShippingStop, StopDeliveryStatus } from '../../../entities/logistics/shipping-stop.entity';
import { ShippingStopLine } from '../../../entities/logistics/shipping-stop-line.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { SalesOrderBatchAllocation } from '../../../entities/sales-orders/sales-order-batch-allocation.entity';
import { SalesOrderDeliveryDrop } from '../../../entities/sales-orders/sales-order-delivery-drop.entity';
import { SalesOrderDetail } from '../../../entities/sales-orders/sales-order-detail.entity';
import { SalesOrderRedelivery } from '../../../entities/sales-orders/sales-order-redelivery.entity';
import { SalesOrderRedeliveryLine } from '../../../entities/sales-orders/sales-order-redelivery-line.entity';
import { CustomerCreditLedgerService } from '../../accounting/services/customer-credit-ledger.service';
import { CustomerDebtLedgerService } from '../../accounting/services/customer-debt-ledger.service';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import { ControlDeskSettingsService } from '../../realtime/control-desk-settings.service';
import { RealtimeGateway } from '../../realtime/realtime.gateway';
import { todayInTimeZone } from '../../planner/planner-week.util';
import { deliveryFolio, openRedelivery } from '../utils/current-delivery.util';
import { isCreditableIncomeInvoice } from '../utils/credit-note.util';
import { OrderDocumentService } from './order-document.service';
import { SalesOrderFulfillmentService } from './sales-order-fulfillment.service';
import { SalesOrderService } from './sales-order.service';

const EPSILON = 0.0005;
const round3 = (value: number) => parseFloat(value.toFixed(3));
const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

interface PendingItem {
  detailId: string;
  quantity: number;
  quantityBase: number;
  reason: string | null;
}

/** Lo que se hace fuera de la transacción del cierre (apartar inventario, cuenta del cliente, avisos). */
export interface DeliveryFollowUp {
  tenantId: string;
  userId: string;
  order: { id: string; folio: string; customer_id: number; fiscal_configuration_id: string | null };
  redelivery: { id: string; number: number; products: number } | null;
  /** Bajó lo que debe el cliente. */
  debtReduction: number;
  /** Ya lo había pagado: queda a su favor. */
  customerCredit: number;
  sourceId: string | null;
  invoiced: boolean;
}

/**
 * Qué pasa con lo que no se entregó: «Se repone» abre otra entrega de la misma orden (OSV-000126-R1,
 * sin cambiar el total) y «Ya no lo quiere» baja el total a lo entregado. Con factura vigente el
 * total no se toca: queda pendiente la nota de crédito.
 */
@Injectable()
export class SalesOrderRedeliveryService {
  private readonly logger = new Logger(SalesOrderRedeliveryService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly settings: ControlDeskSettingsService,
    private readonly salesOrders: SalesOrderService,
    private readonly fulfillment: SalesOrderFulfillmentService,
    private readonly invoices: ElectronicInvoiceService,
    private readonly debtLedger: CustomerDebtLedgerService,
    private readonly creditLedger: CustomerCreditLedgerService,
    private readonly realtime: RealtimeGateway,
    private readonly documents: OrderDocumentService,
  ) {}

  async isEnabled(tenantId: string): Promise<boolean> {
    return !!(await this.settings.get(tenantId)).redelivery_on_return;
  }

  /**
   * Cierre del retorno: aplica la decisión de cada producto y deja el estatus de la orden.
   * Regresa null si la orden no usa este proceso (sigue el cierre de siempre).
   */
  async resolveStop(
    manager: EntityManager,
    params: { tenantId: string; userId: string; stop: ShippingStop; lines: ShippingStopLine[]; enabled: boolean },
  ): Promise<DeliveryFollowUp | null> {
    const { tenantId, userId, stop, lines, enabled } = params;
    if (!enabled && !stop.redelivery_id && !lines.some((line) => line.pending_action)) return null;

    const order = await this.lockOrder(manager, tenantId, stop.sales_order_id);
    const details = await manager.find(SalesOrderDetail, { where: { sales_order_id: order.id } });
    const byId = new Map(details.map((detail) => [detail.id, detail]));
    const redeliver: PendingItem[] = [];
    const drop: PendingItem[] = [];
    for (const line of lines) {
      const quantity = round3(Number(line.returned_good_quantity ?? 0) + Number(line.returned_damaged_quantity ?? 0));
      const detail = byId.get(line.sales_order_detail_id);
      if (quantity <= EPSILON || !detail) continue;
      if (!line.pending_action) {
        throw new BadRequestException(
          `${order.folio}: falta decidir si lo que faltó se lleva después o ya no lo quiere. Reabre la orden y vuelve a aprobarla.`,
        );
      }
      const item: PendingItem = {
        detailId: detail.id,
        quantity,
        quantityBase: round3(quantity * this.baseFactor(detail)),
        reason: line.approved_reason ?? line.reported_reason ?? stop.delivery_reason ?? null,
      };
      (line.pending_action === 'redeliver' ? redeliver : drop).push(item);
    }

    if (stop.redelivery_id) {
      // Lo que no se encontró al armar esta reposición sigue pendiente.
      const missing = await manager.find(SalesOrderRedeliveryLine, { where: { redelivery_id: stop.redelivery_id } });
      for (const line of missing) {
        if (Number(line.missing_quantity) <= EPSILON) continue;
        // Si de ese producto ya no quiso el resto, tampoco espera lo que faltó.
        const current = [...drop, ...redeliver].find((item) => item.detailId === line.sales_order_detail_id);
        if (current) {
          current.quantity = round3(current.quantity + Number(line.missing_quantity));
          current.quantityBase = round3(current.quantityBase + Number(line.missing_quantity_base));
        } else {
          redeliver.push({
            detailId: line.sales_order_detail_id,
            quantity: Number(line.missing_quantity),
            quantityBase: Number(line.missing_quantity_base),
            reason: 'missing',
          });
        }
      }
      await manager.update(
        SalesOrderRedelivery,
        { id: stop.redelivery_id },
        { status: 'done', closed_at: new Date() },
      );
    }

    const followUp = await this.applyDrops(manager, tenantId, userId, order, details, drop, 'return', stop.id);
    if (redeliver.length) {
      followUp.redelivery = await this.openNext(manager, tenantId, userId, order, redeliver, stop.id);
    } else {
      await manager.update(
        SalesOrder,
        { id: order.id, tenant_id: tenantId },
        { general_status: await this.finalStatus(manager, order.id), delivery_date_pending: false, updated_by: userId },
      );
    }
    return followUp;
  }

  /** Después de guardar: aparta lo de la reposición y ajusta la cuenta del cliente. Devuelve avisos. */
  async afterCommit(followUp: DeliveryFollowUp): Promise<string[]> {
    const { tenantId, userId, order } = followUp;
    const warnings: string[] = [];
    if (followUp.debtReduction > 0 && followUp.sourceId) {
      await this.debtLedger
        .captureDeliveryDrop({
          tenantId,
          salesOrderId: order.id,
          dropId: followUp.sourceId,
          amount: followUp.debtReduction,
          userId,
        })
        .catch((error) => this.logger.error(`Flujo de deuda ${order.folio}: ${(error as Error).message}`));
    }
    if (followUp.customerCredit > 0 && followUp.sourceId && order.fiscal_configuration_id) {
      await this.creditLedger
        .recordCredit({
          tenantId,
          customerId: order.customer_id,
          fiscalConfigurationId: order.fiscal_configuration_id,
          currency: 'MXN',
          amount: followUp.customerCredit,
          salesOrderId: order.id,
          // La columna guarda el origen del saldo: aquí es el producto que no quiso, no una factura.
          electronicInvoiceId: followUp.sourceId,
          notes: `Producto no entregado de ${order.folio}`,
          userId,
        })
        .catch((error) => {
          this.logger.error(`Saldo a favor ${order.folio}: ${(error as Error).message}`);
          warnings.push(`${order.folio}: no se pudo registrar el saldo a favor de $${followUp.customerCredit.toFixed(2)}`);
        });
    }
    if (followUp.redelivery) {
      const folio = deliveryFolio(order.folio, followUp.redelivery.number);
      await this.salesOrders.holdCreatedOrder(order.id, tenantId, userId).catch((error) => {
        this.logger.error(`${folio}: ${(error as Error).message}`);
        warnings.push(`${folio}: no se apartó inventario. Usa «Reservar ahora» en la orden.`);
      });
      await this.documents.createForRedelivery(tenantId, userId, order.id, followUp.redelivery.id).catch((error) => {
        this.logger.error(`N de ${folio}: ${(error as Error).message}`);
        warnings.push(`${folio}: no se generó su notificación (N). Sale con el documento de la orden.`);
      });
      // Ventas pone la fecha de la nueva entrega.
      this.realtime.emitToTenant(tenantId, 'sales-order:backorder', {
        id: order.id,
        folio,
        parent_folio: order.folio,
        products: followUp.redelivery.products,
        kind: 'redelivery',
      });
    }
    return warnings;
  }

  /** El cliente ya no quiere la reposición: se libera lo apartado y la orden cierra con lo entregado. */
  async cancelOpen(salesOrderId: string, tenantId: string, userId: string) {
    const followUp = await this.dataSource.transaction(async (manager) => {
      const order = await this.lockOrder(manager, tenantId, salesOrderId);
      const redelivery = await openRedelivery(manager, order.id);
      if (!redelivery) throw new BadRequestException(`${order.folio} no tiene otra entrega pendiente.`);
      const folio = deliveryFolio(order.folio, redelivery.number);
      const [trip]: { folio: string | null }[] = await manager.query(
        `SELECT sh.folio FROM shipping_stops st JOIN shippings sh ON sh.id = st.shipping_id
          WHERE st.redelivery_id = ? AND sh.status <> 'Cancelado' LIMIT 1`,
        [redelivery.id],
      );
      if (trip) {
        throw new BadRequestException(`${folio} ya va en el viaje ${trip.folio ?? ''}. Quítala del viaje primero.`);
      }

      const details = await manager.find(SalesOrderDetail, { where: { sales_order_id: order.id } });
      const allocations = details.length
        ? await manager.find(SalesOrderBatchAllocation, {
            where: { sales_order_detail_id: In(details.map((detail) => detail.id)), delivered_at: IsNull() },
          })
        : [];
      await this.fulfillment.releaseAllocations(allocations, manager);
      await manager.delete(ControlDeskJob, { sales_order_id: order.id, tenant_id: tenantId });
      await manager.query(`DELETE FROM planner_placements WHERE tenant_id = ? AND sales_order_id = ?`, [
        tenantId,
        order.id,
      ]);
      await manager.update(
        SalesOrderRedelivery,
        { id: redelivery.id },
        { status: 'cancelled', closed_at: new Date() },
      );
      await manager.query(
        `UPDATE order_documents SET cancelled_at = NOW(), cancelled_by = ? WHERE redelivery_id = ? AND cancelled_at IS NULL`,
        [userId, redelivery.id],
      );
      const items = redelivery.lines.map((line) => ({
        detailId: line.sales_order_detail_id,
        quantity: round3(Number(line.quantity) + Number(line.missing_quantity)),
        quantityBase: round3(Number(line.quantity_base) + Number(line.missing_quantity_base)),
        reason: line.reason,
      }));
      const result = await this.applyDrops(
        manager, tenantId, userId, order, details, items, 'redelivery_cancelled', redelivery.id,
      );
      await manager.update(
        SalesOrder,
        { id: order.id, tenant_id: tenantId },
        { general_status: await this.finalStatus(manager, order.id), delivery_date_pending: false, updated_by: userId },
      );
      return result;
    });
    await this.afterCommit(followUp);
    return this.forOrder(salesOrderId, tenantId);
  }

  /** La factura se canceló: ahora sí baja el total por lo que el cliente ya no quiso. */
  async applyPendingDrops(salesOrderId: string, tenantId: string, userId: string) {
    const followUp = await this.dataSource.transaction(async (manager) => {
      const order = await this.lockOrder(manager, tenantId, salesOrderId);
      if (await this.isInvoiced(tenantId, order.id)) {
        throw new BadRequestException(`${order.folio} tiene factura vigente: la diferencia va con nota de crédito.`);
      }
      const drops = await manager.find(SalesOrderDeliveryDrop, {
        where: { tenant_id: tenantId, sales_order_id: order.id, status: 'credit_note' },
      });
      if (!drops.length) throw new BadRequestException(`${order.folio} no tiene diferencias pendientes.`);
      const details = await manager.find(SalesOrderDetail, { where: { sales_order_id: order.id } });
      const effect = await this.lowerTotal(manager, tenantId, userId, order, details, drops);
      await manager.update(
        SalesOrderDeliveryDrop,
        { id: In(drops.map((row) => row.id)) },
        { status: 'applied', applied_at: new Date() },
      );
      return this.followUp(tenantId, userId, order, { ...effect, sourceId: drops[0].id });
    });
    await this.afterCommit(followUp);
    return this.forOrder(salesOrderId, tenantId);
  }

  /** Historial de entregas de la orden y lo que falta por resolver. */
  async forOrder(salesOrderId: string, tenantId: string) {
    const manager = this.dataSource.manager;
    const [redeliveries, drops, details] = await Promise.all([
      manager.find(SalesOrderRedelivery, {
        where: { tenant_id: tenantId, sales_order_id: salesOrderId },
        relations: ['lines'],
        order: { number: 'ASC' },
      }),
      manager.find(SalesOrderDeliveryDrop, {
        where: { tenant_id: tenantId, sales_order_id: salesOrderId },
        order: { created_at: 'ASC' },
      }),
      manager.find(SalesOrderDetail, {
        where: { sales_order_id: salesOrderId },
        relations: ['product', 'product_uom', 'product_uom.uom'],
      }),
    ]);
    if (!redeliveries.length && !drops.length) return null;
    const names = new Map(
      details.map((detail) => [
        detail.id,
        {
          product_name: detail.custom_description?.trim() || detail.product?.name || 'Producto',
          uom_name: detail.product_uom?.uom?.name ?? null,
        },
      ]),
    );
    const nameOf = (id: string) => names.get(id) ?? { product_name: 'Producto', uom_name: null };

    const stops: Array<{
      id: string;
      number: number | null;
      redelivery_id: string | null;
      status: StopDeliveryStatus | null;
      receiver_name: string | null;
      reported_at: Date | null;
      trip_id: string;
      trip_folio: string | null;
      trip_status: string;
      shipping_date: string;
      driver_name: string | null;
    }> = await manager.query(
      `SELECT st.id, st.redelivery_number AS number, st.redelivery_id,
              COALESCE(st.approved_status, st.delivery_status) AS status,
              st.delivery_receiver_name AS receiver_name, st.delivery_reported_at AS reported_at,
              sh.id AS trip_id, sh.folio AS trip_folio, sh.status AS trip_status,
              DATE_FORMAT(sh.shipping_date, '%Y-%m-%d') AS shipping_date,
              NULLIF(TRIM(CONCAT_WS(' ', u.first_name, u.last_name)), '') AS driver_name
         FROM shipping_stops st
         JOIN shippings sh ON sh.id = st.shipping_id
         LEFT JOIN users u ON u.id = sh.driver_id
        WHERE st.tenant_id = ? AND st.sales_order_id = ? AND sh.status <> 'Cancelado'
        ORDER BY COALESCE(st.redelivery_number, 0)`,
      [tenantId, salesOrderId],
    );
    const stopLines = stops.length
      ? await manager.find(ShippingStopLine, {
          where: { tenant_id: tenantId, shipping_stop_id: In(stops.map((stop) => stop.id)) },
        })
      : [];
    const [order]: { folio: string; total: string; paid: string }[] = await manager.query(
      `SELECT so.folio, so.total,
              (SELECT COALESCE(SUM(p.amount), 0) FROM inv_s_sales_order_payments p
                WHERE p.sales_order_id = so.id AND p.tenant_id = so.tenant_id) AS paid
         FROM inv_s_sales_orders so WHERE so.id = ? AND so.tenant_id = ?`,
      [salesOrderId, tenantId],
    );

    const deliveries = [null, ...redeliveries].map((redelivery) => {
      const stop = stops.find((row) => (row.redelivery_id ?? null) === (redelivery?.id ?? null)) ?? null;
      const lines = stop ? stopLines.filter((line) => line.shipping_stop_id === stop.id) : [];
      return {
        number: redelivery?.number ?? 0,
        folio: deliveryFolio(order?.folio ?? '', redelivery?.number),
        status: redelivery?.status ?? 'done',
        result: stop?.status ?? null,
        trip_id: stop?.trip_id ?? null,
        trip_folio: stop?.trip_folio ?? null,
        trip_status: stop?.trip_status ?? null,
        shipping_date: stop?.shipping_date ?? null,
        driver_name: stop?.driver_name ?? null,
        receiver_name: stop?.receiver_name ?? null,
        reported_at: stop?.reported_at ?? null,
        lines: lines.length
          ? lines.map((line) => ({
              ...nameOf(line.sales_order_detail_id),
              reason: line.approved_reason ?? line.reported_reason ?? null,
              reason_notes: line.approved_reason ? line.approved_notes : line.reported_notes,
              quantity: Number(line.ordered_quantity),
              delivered: (line.delivered_quantity ?? line.reported_delivered_quantity) == null
                ? null
                : Number(line.delivered_quantity ?? line.reported_delivered_quantity),
            }))
          : (redelivery?.lines ?? []).map((line) => ({
              ...nameOf(line.sales_order_detail_id),
              quantity: round3(Number(line.quantity) + Number(line.missing_quantity)),
              delivered: null as number | null,
            })),
      };
    });

    const pendingNote = round2(
      drops.filter((row) => row.status === 'credit_note').reduce((sum, row) => sum + Number(row.amount), 0),
    );
    const invoice = pendingNote > 0 ? await this.incomeInvoice(tenantId, salesOrderId) : null;
    const invoiced = !!invoice;
    const issued = pendingNote > 0 ? await this.creditedDrops(drops) : 0;
    const open = redeliveries.find((row) => row.status === 'open') ?? null;
    return {
      deliveries,
      open_number: open?.number ?? null,
      /** Se puede cancelar mientras no vaya en un viaje. */
      can_cancel_open: !!open && !stops.some((stop) => stop.redelivery_id === open.id),
      dropped: drops.map((row) => ({
        ...nameOf(row.sales_order_detail_id),
        quantity: Number(row.quantity),
        amount: Number(row.amount),
        status: row.status,
        created_at: row.created_at,
      })),
      /** Pagó más de lo que recibió: la diferencia está a su favor. */
      customer_credit: drops.some((row) => row.status === 'applied')
        ? round2(Math.max(0, Number(order?.paid ?? 0) - Number(order?.total ?? 0)))
        : 0,
      credit_note_pending: invoiced ? round2(Math.max(0, pendingNote - issued)) : 0,
      /** Factura sobre la que va la nota. */
      credit_note_invoice_id: invoice && isCreditableIncomeInvoice(invoice) ? invoice.id : null,
      /** La factura ya no está vigente: la diferencia se puede bajar del total. */
      can_apply_drops: pendingNote > 0 && !invoiced,
    };
  }

  // ---------------------------------------------------------------- Apoyo

  private async openNext(
    manager: EntityManager,
    tenantId: string,
    userId: string,
    order: SalesOrder,
    items: PendingItem[],
    stopId: string,
  ) {
    const [{ last }]: { last: number | string | null }[] = await manager.query(
      `SELECT MAX(number) AS last FROM sales_order_redeliveries WHERE sales_order_id = ?`,
      [order.id],
    );
    const number = Number(last ?? 0) + 1;
    const saved = await manager.save(
      manager.create(SalesOrderRedelivery, {
        tenant_id: tenantId,
        sales_order_id: order.id,
        number,
        status: 'open',
        source_shipping_stop_id: stopId,
        created_by: userId,
      }),
    );
    for (const item of items) {
      await manager.save(
        manager.create(SalesOrderRedeliveryLine, {
          redelivery_id: saved.id,
          sales_order_detail_id: item.detailId,
          quantity: item.quantity,
          quantity_base: item.quantityBase,
          reason: item.reason,
        }),
      );
    }
    // Lo que sigue asignado ya lo tiene el cliente: no cuenta como apartado para la reposición.
    await manager.query(
      `UPDATE inv_s_sales_order_batch_allocations a
         JOIN inv_s_sales_order_details d ON d.id = a.sales_order_detail_id
          SET a.delivered_at = NOW()
        WHERE d.sales_order_id = ? AND a.delivered_at IS NULL`,
      [order.id],
    );
    await manager.delete(ControlDeskJob, { sales_order_id: order.id, tenant_id: tenantId });
    await manager.query(`DELETE FROM planner_placements WHERE tenant_id = ? AND sales_order_id = ?`, [
      tenantId,
      order.id,
    ]);
    await manager.update(
      SalesOrder,
      { id: order.id, tenant_id: tenantId },
      {
        general_status: 'Creada',
        requires_selection_assembly: true,
        for_shipping: true,
        // La columna es obligatoria: queda hoy, marcada «por definir» hasta que Ventas la ponga.
        expected_delivery_date: new Date(`${todayInTimeZone(new Date())}T12:00:00`),
        delivery_date_pending: true,
        corroborated_at: null,
        corroborated_by: null,
        updated_by: userId,
      },
    );
    return { id: saved.id, number, products: items.length };
  }

  private async applyDrops(
    manager: EntityManager,
    tenantId: string,
    userId: string,
    order: SalesOrder,
    details: SalesOrderDetail[],
    items: PendingItem[],
    source: SalesOrderDeliveryDrop['source'],
    sourceId: string,
  ): Promise<DeliveryFollowUp> {
    if (!items.length) return this.followUp(tenantId, userId, order, {});
    const invoiced = await this.isInvoiced(tenantId, order.id);
    const drops: SalesOrderDeliveryDrop[] = [];
    for (const item of items) {
      drops.push(
        await manager.save(
          manager.create(SalesOrderDeliveryDrop, {
            tenant_id: tenantId,
            sales_order_id: order.id,
            sales_order_detail_id: item.detailId,
            quantity: item.quantity,
            quantity_base: item.quantityBase,
            amount: this.amountOf(order, details, item),
            source,
            source_id: sourceId,
            status: invoiced ? 'credit_note' : 'applied',
            reason: item.reason,
            created_by: userId,
            applied_at: invoiced ? null : new Date(),
          }),
        ),
      );
    }
    const effect = invoiced
      ? { debtReduction: 0, customerCredit: 0 }
      : await this.lowerTotal(manager, tenantId, userId, order, details, drops);
    return this.followUp(tenantId, userId, order, { ...effect, sourceId: drops[0].id, invoiced });
  }

  /** Baja las cantidades y recalcula; separa lo que reduce la deuda de lo que ya estaba pagado. */
  private async lowerTotal(
    manager: EntityManager,
    tenantId: string,
    userId: string,
    order: SalesOrder,
    details: SalesOrderDetail[],
    drops: SalesOrderDeliveryDrop[],
  ): Promise<{ debtReduction: number; customerCredit: number }> {
    for (const row of drops) {
      const detail = details.find((item) => item.id === row.sales_order_detail_id);
      if (!detail) continue;
      const before = Number(detail.quantity);
      detail.quantity_ordered = detail.quantity_ordered ?? before;
      detail.quantity = round3(Math.max(0, before - Number(row.quantity)));
      detail.quantity_base_uom = round3(Math.max(0, Number(detail.quantity_base_uom) - Number(row.quantity_base)));
      await manager.update(
        SalesOrderDetail,
        { id: detail.id },
        {
          quantity: detail.quantity,
          quantity_base_uom: detail.quantity_base_uom,
          quantity_ordered: detail.quantity_ordered,
          updated_by: userId,
        },
      );
    }
    const previous = Number(order.total || 0);
    await this.salesOrders.recomputeTotals({ manager } as never, order.id, tenantId, userId, { skipCreditCheck: true });
    const [{ total, paid }]: { total: string; paid: string }[] = await manager.query(
      `SELECT so.total,
              (SELECT COALESCE(SUM(p.amount), 0) FROM inv_s_sales_order_payments p
                WHERE p.sales_order_id = so.id AND p.tenant_id = so.tenant_id) AS paid
         FROM inv_s_sales_orders so WHERE so.id = ?`,
      [order.id],
    );
    const next = Number(total);
    const amountPaid = Number(paid);
    if (amountPaid > 0 && amountPaid + 0.005 >= next && order.payment_status !== 'Pagado') {
      await manager.update(SalesOrder, { id: order.id, tenant_id: tenantId }, { payment_status: 'Pagado' });
    }
    const pending = (value: number) => Math.max(0, value - amountPaid);
    const credit = (value: number) => Math.max(0, amountPaid - value);
    return {
      debtReduction: round2(Math.max(0, pending(previous) - pending(next))),
      customerCredit: round2(Math.max(0, credit(next) - credit(previous))),
    };
  }

  /** Parte del total (con descuentos e impuestos) que corresponde a esa cantidad. */
  private amountOf(order: SalesOrder, details: SalesOrderDetail[], item: PendingItem): number {
    const gross = (detail: SalesOrderDetail, quantity: number) =>
      quantity *
      Math.max(0, Number(detail.unit_price || 0) - Number(detail.discount_unit || 0)) *
      (1 + (Number(detail.iva_percentage || 0) + Number(detail.ieps_percentage || 0)) / 100);
    const all = details.reduce((sum, detail) => sum + gross(detail, Number(detail.quantity)), 0);
    const detail = details.find((row) => row.id === item.detailId);
    if (!detail || all <= 0) return 0;
    return round2((gross(detail, item.quantity) / all) * Number(order.total || 0));
  }

  private async finalStatus(manager: EntityManager, salesOrderId: string): Promise<string> {
    const [{ delivered }]: { delivered: string | null }[] = await manager.query(
      `SELECT SUM(l.delivered_quantity) AS delivered
         FROM shipping_stop_lines l
         JOIN shipping_stops st ON st.id = l.shipping_stop_id
         JOIN shippings sh ON sh.id = st.shipping_id
        WHERE st.sales_order_id = ? AND st.approved_status IS NOT NULL AND sh.status <> 'Cancelado'`,
      [salesOrderId],
    );
    if (Number(delivered ?? 0) <= EPSILON) return 'No entregada';
    const dropped = await manager.count(SalesOrderDeliveryDrop, { where: { sales_order_id: salesOrderId } });
    return dropped ? 'Entregada parcial' : 'Entregada';
  }

  private async isInvoiced(tenantId: string, salesOrderId: string): Promise<boolean> {
    return !!(await this.incomeInvoice(tenantId, salesOrderId));
  }

  /** La de la mercancía va antes que la de un anticipo. */
  private async incomeInvoice(tenantId: string, salesOrderId: string) {
    const vigentes = await this.invoices.findVigenteBySource(tenantId, 'sales_orders', salesOrderId);
    const income = vigentes.filter((invoice) => (invoice.tipo_comprobante || 'I').toUpperCase() === 'I');
    return income.find((invoice) => isCreditableIncomeInvoice(invoice)) ?? income[0] ?? null;
  }

  /** Importe de las devoluciones que ya tienen su nota en proceso o timbrada. */
  private async creditedDrops(drops: SalesOrderDeliveryDrop[]): Promise<number> {
    const ids = drops.map((row) => row.credit_note_request_id).filter(Boolean);
    if (!ids.length) return 0;
    const rows: { id: string }[] = await this.dataSource.query(
      `SELECT r.id FROM credit_note_requests r LEFT JOIN electronic_invoices n ON n.id = r.credit_note_id
        WHERE r.id IN (?) AND (r.status IN ('approval', 'ready')
           OR (r.status = 'stamped' AND COALESCE(n.sat_status, '') <> 'Cancelado' AND n.stamp_status <> 'cancelled'))`,
      [ids],
    );
    const covered = new Set(rows.map((row) => row.id));
    return drops
      .filter((row) => row.status === 'credit_note' && covered.has(row.credit_note_request_id ?? ''))
      .reduce((sum, row) => sum + Number(row.amount), 0);
  }

  private async lockOrder(manager: EntityManager, tenantId: string, id: string): Promise<SalesOrder> {
    const order = await manager.findOne(SalesOrder, {
      where: { id, tenant_id: tenantId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!order) throw new NotFoundException('Orden de venta no encontrada');
    return order;
  }

  private followUp(
    tenantId: string,
    userId: string,
    order: SalesOrder,
    effect: Partial<Pick<DeliveryFollowUp, 'debtReduction' | 'customerCredit' | 'sourceId' | 'invoiced'>>,
  ): DeliveryFollowUp {
    return {
      tenantId,
      userId,
      order: {
        id: order.id,
        folio: order.folio,
        customer_id: order.customer_id,
        fiscal_configuration_id: order.fiscal_configuration_id ?? null,
      },
      redelivery: null,
      debtReduction: effect.debtReduction ?? 0,
      customerCredit: effect.customerCredit ?? 0,
      sourceId: effect.sourceId ?? null,
      invoiced: effect.invoiced ?? false,
    };
  }

  private baseFactor(detail: SalesOrderDetail): number {
    const quantity = Number(detail.quantity || 0);
    const base = Number(detail.quantity_base_uom || 0);
    return quantity > 0 && base > 0 ? base / quantity : 1;
  }
}
