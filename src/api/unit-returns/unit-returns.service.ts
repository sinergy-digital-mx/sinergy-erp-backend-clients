import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, EntityManager, IsNull, Repository } from 'typeorm';
import {
  ACTIVE_SHIPPING_STATUSES,
  Shipping,
} from '../../entities/logistics/shipping.entity';
import {
  ShippingStop,
  StopDeliveryStatus,
} from '../../entities/logistics/shipping-stop.entity';
import {
  ShippingStopLine,
  ShippingStopLinePendingAction,
} from '../../entities/logistics/shipping-stop-line.entity';
import {
  DeliveryFollowUp,
  SalesOrderRedeliveryService,
} from '../sales-orders/services/sales-order-redelivery.service';
import { applyRedelivery, deliveryFolio, redeliveriesById } from '../sales-orders/utils/current-delivery.util';
import { SalesOrder } from '../../entities/sales-orders/sales-order.entity';
import { SalesOrderDetail } from '../../entities/sales-orders/sales-order-detail.entity';
import { SalesOrderBatchAllocation } from '../../entities/sales-orders/sales-order-batch-allocation.entity';
import { InventoryBatch } from '../../entities/purchase-orders/inventory-batch.entity';
import { ProductItemKind } from '../../entities/products/product-item-kind.enum';
import { InventoryStockLedgerMovementType } from '../../entities/inventory/inventory-stock-ledger-movement-type.enum';
import { WasteReason, WasteSource } from '../../entities/waste/waste.enums';
import {
  InventoryStockLedgerService,
  STOCK_LEDGER_REFERENCE,
} from '../inventory/services/inventory-stock-ledger.service';
import { InventoryStockLedgerValuationService } from '../inventory/services/inventory-stock-ledger-valuation.service';
import { roundStockMoney } from '../inventory/utils/stock-ledger-valuation.util';
import { InventoryTransferService } from '../inventory/services/inventory-transfer.service';
import { WasteService } from '../waste/waste.service';
import {
  ShippingDeliveryService,
  toQty,
} from '../shippings/services/shipping-delivery.service';
import {
  ApproveStopDto,
  CloseUnitReturnDto,
  QueryUnitReturnsDto,
  QueryUnitReturnStatsDto,
} from './dto/unit-return.dto';

const QTY_EPSILON = 0.0005;

/** Estatus final de la OV según el resultado aprobado. */
export const SALES_ORDER_DELIVERY_STATUS: Record<StopDeliveryStatus, string> = {
  delivered: 'Entregada',
  partial: 'Entregada parcial',
  not_delivered: 'No entregada',
};

interface LineDecision {
  detail: SalesOrderDetail;
  ordered: number;
  delivered: number;
  good: number;
  damaged: number;
}

interface BatchPortion {
  batchId: string;
  quantityBase: number;
}

/**
 * Retorno de unidad: al regresar el camión se revisa lo que vuelve contra el
 * pre-reporte del chofer, se aprueba cada orden y se cierra el envío (libera la unidad).
 * Al cerrar: lo bueno regresa al inventario (kardex sale_reversal) y lo dañado se
 * registra como merma (WasteService, origen "return").
 */
@Injectable()
export class UnitReturnsService {
  private readonly logger = new Logger(UnitReturnsService.name);

  constructor(
    @InjectRepository(Shipping)
    private readonly shippingRepo: Repository<Shipping>,
    @InjectRepository(ShippingStop)
    private readonly stopRepo: Repository<ShippingStop>,
    private readonly dataSource: DataSource,
    private readonly delivery: ShippingDeliveryService,
    private readonly stockLedger: InventoryStockLedgerService,
    private readonly stockLedgerValuation: InventoryStockLedgerValuationService,
    private readonly transfers: InventoryTransferService,
    private readonly waste: WasteService,
    private readonly redeliveries: SalesOrderRedeliveryService,
  ) {}

  // ---------------------------------------------------------------- Lectura

  async list(tenantId: string, query: QueryUnitReturnsDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const status = query.status ?? 'pending';

    const qb = this.shippingRepo
      .createQueryBuilder('shipping')
      .leftJoinAndSelect('shipping.truck', 'truck')
      .leftJoinAndSelect('shipping.driver', 'driver')
      .leftJoinAndSelect('shipping.origin_billing_branch', 'branch')
      .where('shipping.tenant_id = :tenantId', { tenantId })
      .andWhere(
        'EXISTS (SELECT 1 FROM shipping_stops s WHERE s.shipping_id = shipping.id)',
      );

    if (status === 'pending') {
      qb.andWhere('shipping.status = :inRoute', { inRoute: 'En Ruta' });
    } else if (status === 'closed') {
      qb.andWhere('shipping.returned_at IS NOT NULL');
    } else {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('shipping.status = :inRoute', { inRoute: 'En Ruta' })
            .orWhere('shipping.returned_at IS NOT NULL'),
        ),
      );
    }
    if (query.billing_branch_id) {
      qb.andWhere('shipping.origin_billing_branch_id = :branch', {
        branch: query.billing_branch_id,
      });
    }
    if (query.driver_id) {
      qb.andWhere('shipping.driver_id = :driver', { driver: query.driver_id });
    }
    if (query.date_from) {
      qb.andWhere('shipping.shipping_date >= :from', { from: query.date_from });
    }
    if (query.date_to) {
      qb.andWhere('shipping.shipping_date <= :to', { to: query.date_to });
    }

    qb.orderBy(status === 'closed' ? 'shipping.returned_at' : 'shipping.shipping_date', 'DESC')
      .addOrderBy('shipping.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [rows, total] = await qb.getManyAndCount();
    const progress = await this.delivery.progressByShipping(
      tenantId,
      rows.map((r) => r.id),
    );
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
      data: rows.map((row) => {
        const driver = row.driver;
        return {
          id: row.id,
          shipping_date: row.shipping_date,
          status: row.status,
          driver_id: row.driver_id,
          driver_name: driver
            ? [driver.first_name, driver.last_name].filter(Boolean).join(' ').trim() ||
              driver.email
            : null,
          truck_name: row.truck?.name ?? null,
          truck_placa: row.truck?.placa ?? null,
          origin_billing_branch_id: row.origin_billing_branch_id,
          origin_billing_branch_name: row.origin_billing_branch?.code ?? null,
          returned_at: row.returned_at,
          return_started_at: row.return_started_at ?? null,
          folio: row.folio ?? null,
          progress: progress.get(row.id) ?? null,
        };
      }),
      total,
      page,
      limit,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  }

  /** Números de la tira: en ruta, entregas por aprobar, listos para cerrar, cerrados hoy. */
  async stats(tenantId: string, query: QueryUnitReturnStatsDto) {
    const params: unknown[] = [tenantId];
    let branchSql = '';
    if (query.billing_branch_id) {
      branchSql = ' AND sh.origin_billing_branch_id = ?';
      params.push(query.billing_branch_id);
    }
    const rows: Array<Record<string, string | number | null>> = await this.dataSource.query(
      `
      SELECT
        COUNT(DISTINCT CASE WHEN sh.status = 'En Ruta' THEN sh.id END) AS in_route,
        SUM(CASE WHEN sh.status = 'En Ruta' THEN 1 ELSE 0 END) AS stops_total,
        SUM(CASE WHEN sh.status = 'En Ruta'
                  AND COALESCE(st.approved_status, st.delivery_status) IN ('delivered', 'partial')
            THEN 1 ELSE 0 END) AS stops_delivered,
        SUM(CASE WHEN sh.status = 'En Ruta' AND st.delivery_status IS NOT NULL
                  AND st.approved_status IS NULL THEN 1 ELSE 0 END) AS pending_approval,
        COUNT(DISTINCT CASE WHEN sh.returned_at >= CURDATE() THEN sh.id END) AS closed_today
      FROM shippings sh
      JOIN shipping_stops st ON st.shipping_id = sh.id
      WHERE sh.tenant_id = ?${branchSql}
        AND (sh.status = 'En Ruta' OR sh.returned_at >= CURDATE())
      `,
      params,
    );
    const ready: Array<{ total: string | number }> = await this.dataSource.query(
      `
      SELECT COUNT(*) AS total FROM shippings sh
      WHERE sh.tenant_id = ?${branchSql}
        AND sh.status = 'En Ruta'
        AND EXISTS (SELECT 1 FROM shipping_stops s WHERE s.shipping_id = sh.id)
        AND NOT EXISTS (
          SELECT 1 FROM shipping_stops s WHERE s.shipping_id = sh.id AND s.approved_status IS NULL
        )
      `,
      params,
    );
    const row = rows[0] ?? {};
    return {
      in_route: Number(row.in_route ?? 0),
      stops_total: Number(row.stops_total ?? 0),
      stops_delivered: Number(row.stops_delivered ?? 0),
      pending_approval: Number(row.pending_approval ?? 0),
      ready_to_close: Number(ready[0]?.total ?? 0),
      closed_today: Number(row.closed_today ?? 0),
    };
  }

  findOne(id: string, tenantId: string) {
    return this.view(id, tenantId);
  }

  /** La vista dice si hay que decidir qué se repone (configuración de la organización). */
  private async view(id: string, tenantId: string) {
    const [view, managed] = await Promise.all([
      this.delivery.getShipmentView(id, tenantId),
      this.redeliveries.isEnabled(tenantId),
    ]);
    return { ...view, redelivery_enabled: managed };
  }

  // ---------------------------------------------------------------- Aprobación

  /** La unidad llegó: desde aquí Logística ya no mueve órdenes ni cambia chofer. */
  async start(id: string, tenantId: string, userId: string) {
    const shipping = await this.getOpenShipping(id, tenantId);
    if (shipping.status !== 'En Ruta') {
      throw new BadRequestException('El viaje todavía no sale a ruta');
    }
    if (!shipping.return_started_at) {
      await this.markStarted(shipping, userId);
      await this.delivery.emitChange(tenantId, id, { return_started: true, source: 'operator' });
    }
    return this.view(id, tenantId);
  }

  private async markStarted(shipping: Shipping, userId: string): Promise<void> {
    await this.shippingRepo.update(
      { id: shipping.id, tenant_id: shipping.tenant_id },
      { return_started_at: new Date(), return_started_by: userId },
    );
  }

  /** Aprueba el resultado de una orden (no mueve inventario: eso pasa al cerrar). */
  async approveStop(
    shippingId: string,
    stopId: string,
    tenantId: string,
    userId: string,
    dto: ApproveStopDto,
  ) {
    const shipping = await this.getOpenShipping(shippingId, tenantId);
    const stop = await this.stopRepo.findOne({
      where: { id: stopId, shipping_id: shipping.id, tenant_id: tenantId },
    });
    if (!stop) throw new NotFoundException('Parada no encontrada');

    const details = await this.goodsDetails(this.dataSource.manager, stop);
    const lineRepo = this.dataSource.getRepository(ShippingStopLine);
    const existing = await lineRepo.find({
      where: { tenant_id: tenantId, shipping_stop_id: stop.id },
    });
    const decisions = this.decide(dto, stop, details, existing);
    const managed = !!stop.redelivery_id || (await this.redeliveries.isEnabled(tenantId));
    const actions = this.pendingActions(dto, decisions, managed);
    const reasons = new Map((dto.lines ?? []).map((l) => [l.sales_order_detail_id, l]));
    if (!shipping.return_started_at) await this.markStarted(shipping, userId);

    await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(ShippingStopLine);
      for (const d of decisions) {
        const row =
          existing.find((l) => l.sales_order_detail_id === d.detail.id) ??
          repo.create({
            tenant_id: tenantId,
            shipping_stop_id: stop.id,
            sales_order_detail_id: d.detail.id,
            product_id: d.detail.product_id,
          });
        row.ordered_quantity = d.ordered;
        row.delivered_quantity = d.delivered;
        row.returned_good_quantity = d.good;
        row.returned_damaged_quantity = d.damaged;
        row.pending_action = actions.get(d.detail.id) ?? null;
        const given = d.good + d.damaged > QTY_EPSILON ? reasons.get(d.detail.id) : undefined;
        row.approved_reason = given?.reason ?? null;
        row.approved_notes = given?.reason_notes?.trim() || null;
        await repo.save(row);
      }
      await manager.update(
        ShippingStop,
        { id: stop.id },
        {
          approved_status: dto.status,
          approval_notes: dto.notes?.trim() || null,
          approved_at: new Date(),
          approved_by: userId,
        },
      );
    });

    await this.delivery.emitChange(tenantId, shipping.id, {
      stop_id: stop.id,
      sales_order_id: stop.sales_order_id,
      approved_status: dto.status,
      source: 'operator',
    });
    return this.view(shipping.id, tenantId);
  }

  /** Quita la aprobación de una orden (mientras el envío siga abierto). */
  async reopenStop(shippingId: string, stopId: string, tenantId: string) {
    const shipping = await this.getOpenShipping(shippingId, tenantId);
    const result = await this.stopRepo.update(
      { id: stopId, shipping_id: shipping.id, tenant_id: tenantId },
      { approved_status: null, approval_notes: null, approved_at: null, approved_by: null },
    );
    if (!result.affected) throw new NotFoundException('Parada no encontrada');
    await this.delivery.emitChange(tenantId, shipping.id, { stop_id: stopId, source: 'operator' });
    return this.view(shipping.id, tenantId);
  }

  /** Qué pasa con cada producto que no se entregó completo: se repone o ya no lo quiere. */
  private pendingActions(
    dto: ApproveStopDto,
    decisions: LineDecision[],
    managed: boolean,
  ): Map<string, ShippingStopLinePendingAction> {
    const result = new Map<string, ShippingStopLinePendingAction>();
    if (!managed) return result;
    const input = new Map((dto.lines ?? []).map((l) => [l.sales_order_detail_id, l.pending_action]));
    for (const { detail, good, damaged } of decisions) {
      if (good + damaged <= QTY_EPSILON) continue;
      const action = input.get(detail.id);
      if (!action) {
        throw new BadRequestException(`${this.label(detail)}: indica si se le lleva después o ya no lo quiere`);
      }
      result.set(detail.id, action);
    }
    return result;
  }

  private decide(
    dto: ApproveStopDto,
    stop: ShippingStop,
    details: SalesOrderDetail[],
    existing: ShippingStopLine[],
  ): LineDecision[] {
    const input = new Map((dto.lines ?? []).map((l) => [l.sales_order_detail_id, l]));
    let anyDelivered = false;
    let anyReturned = false;

    const decisions = details.map((detail): LineDecision => {
      const ordered = toQty(detail.quantity);
      if (dto.status === 'delivered') {
        return { detail, ordered, delivered: ordered, good: 0, damaged: 0 };
      }
      const given = input.get(detail.id);
      let delivered: number;
      let good: number;
      let damaged: number;
      if (given) {
        delivered = toQty(given.delivered_quantity);
        good = toQty(given.returned_good_quantity);
        damaged = toQty(given.returned_damaged_quantity);
      } else {
        // Sin captura: se toma el pre-reporte del chofer y el motivo decide bueno / dañado.
        const reported = existing.find((l) => l.sales_order_detail_id === detail.id);
        delivered =
          dto.status === 'not_delivered'
            ? 0
            : toQty(reported?.reported_delivered_quantity ?? ordered);
        const returned = toQty(ordered - delivered);
        const damagedByDefault = (reported?.reported_reason ?? stop.delivery_reason) === 'damaged';
        good = damagedByDefault ? 0 : returned;
        damaged = damagedByDefault ? returned : 0;
      }
      if (dto.status === 'not_delivered' && delivered > QTY_EPSILON) {
        throw new BadRequestException(
          `${this.label(detail)}: una orden no entregada no puede tener cantidad entregada`,
        );
      }
      if (Math.abs(delivered + good + damaged - ordered) > QTY_EPSILON) {
        throw new BadRequestException(
          `${this.label(detail)}: entregado + devuelto debe sumar ${ordered}`,
        );
      }
      if (delivered > QTY_EPSILON) anyDelivered = true;
      if (good + damaged > QTY_EPSILON) anyReturned = true;
      return { detail, ordered, delivered, good, damaged };
    });

    if (dto.status === 'partial' && (!anyDelivered || !anyReturned)) {
      throw new BadRequestException(
        'En una entrega parcial debe haber algo entregado y algo devuelto',
      );
    }
    return decisions;
  }

  // ---------------------------------------------------------------- Cierre

  /**
   * Cierra el envío: aplica devoluciones al inventario / merma, deja el estatus final
   * en cada OV y marca el viaje como Completado (la unidad queda libre).
   */
  async close(id: string, tenantId: string, userId: string, dto: CloseUnitReturnDto) {
    const shipping = await this.getOpenShipping(id, tenantId);
    const stops = await this.stopRepo.find({
      where: { shipping_id: shipping.id, tenant_id: tenantId },
      relations: ['sales_order'],
    });
    if (!stops.length) {
      throw new BadRequestException('El envío no tiene órdenes que revisar');
    }
    const pending = stops.filter((s) => !s.approved_status);
    if (pending.length) {
      throw new BadRequestException(
        pending.length === 1
          ? 'Falta aprobar 1 orden antes de cerrar'
          : `Faltan aprobar ${pending.length} órdenes antes de cerrar`,
      );
    }

    const warnings: string[] = [];
    const managed = await this.redeliveries.isEnabled(tenantId);
    const followUps: DeliveryFollowUp[] = [];
    await this.dataSource.transaction(async (manager) => {
      const locked = await manager.findOne(Shipping, {
        where: { id: shipping.id, tenant_id: tenantId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!locked || !ACTIVE_SHIPPING_STATUSES.includes(locked.status)) {
        throw new BadRequestException('El envío ya fue cerrado');
      }
      await this.transfers.assertReceivedBeforeClose(manager, tenantId, shipping.id);

      for (const stop of stops) {
        const folio = deliveryFolio(stop.sales_order?.folio ?? null, stop.redelivery_number);
        const lines = await manager.find(ShippingStopLine, {
          where: { tenant_id: tenantId, shipping_stop_id: stop.id },
        });
        for (const line of lines) {
          const good = toQty(line.returned_good_quantity);
          const damaged = toQty(line.returned_damaged_quantity);
          if (good <= QTY_EPSILON && damaged <= QTY_EPSILON) continue;
          const detail = await manager.findOne(SalesOrderDetail, {
            where: { id: line.sales_order_detail_id },
            relations: ['product'],
          });
          if (!detail) continue;
          const factor = this.baseFactor(detail);
          let restocked = 0;

          if (good > QTY_EPSILON) {
            const portions = await this.returnToBatches(
              manager, tenantId, detail, good * factor, userId, folio, stop.sales_order_id,
              'Devolución en buen estado (retorno de unidad)',
            );
            const back = portions.reduce((sum, p) => sum + p.quantityBase, 0);
            restocked += back / factor;
            if (good * factor - back > QTY_EPSILON) {
              warnings.push(
                `${folio ?? 'OV'} · ${this.label(detail)}: ${toQty(good - back / factor)} no regresó al inventario (sin lote asignado)`,
              );
            }
          }

          if (damaged > QTY_EPSILON) {
            // Mal estado: regresa al lote y sale como merma (queda el rastro en el kardex).
            const portions = await this.returnToBatches(
              manager, tenantId, detail, damaged * factor, userId, folio, stop.sales_order_id,
              'Devolución en mal estado (retorno de unidad)',
            );
            let wasteId: string | null = null;
            for (const portion of portions) {
              const record = await this.waste.registerFromBatch(manager, {
                tenantId,
                batchId: portion.batchId,
                quantity: portion.quantityBase,
                source: WasteSource.RETURN,
                reason:
                  (line.reported_reason ?? stop.delivery_reason) === 'damaged' ? WasteReason.DAMAGE : WasteReason.RETURN,
                notes: `Devolución de ${folio ?? 'orden de venta'} en retorno de unidad`,
                userId,
              });
              wasteId = wasteId ?? record.id;
            }
            const wasted = portions.reduce((sum, p) => sum + p.quantityBase, 0);
            line.waste_status = damaged * factor - wasted > QTY_EPSILON ? 'pending' : 'registered';
            line.waste_reference_id = wasteId;
            if (line.waste_status === 'pending') {
              warnings.push(
                `${folio ?? 'OV'} · ${this.label(detail)}: merma pendiente de registrar (sin lote asignado)`,
              );
            }
          }

          line.restocked_quantity = toQty(restocked);
          await manager.save(ShippingStopLine, line);
        }

        const followUp = await this.redeliveries.resolveStop(manager, {
          tenantId,
          userId,
          stop,
          lines,
          enabled: managed,
        });
        if (followUp) {
          followUps.push(followUp);
          continue;
        }
        await manager.update(
          SalesOrder,
          { id: stop.sales_order_id, tenant_id: tenantId },
          { general_status: SALES_ORDER_DELIVERY_STATUS[stop.approved_status!] },
        );
      }

      await manager.update(
        Shipping,
        { id: shipping.id },
        {
          status: 'Completado',
          returned_at: new Date(),
          returned_by: userId,
          return_notes: dto.notes?.trim() || null,
          edited_by: userId,
        },
      );
    });

    for (const followUp of followUps) {
      warnings.push(...(await this.redeliveries.afterCommit(followUp)));
    }
    if (warnings.length) {
      this.logger.warn(`Retorno ${shipping.id}: ${warnings.join(' | ')}`);
    }
    await this.delivery.emitChange(tenantId, shipping.id, { closed: true, source: 'operator' });
    const view = await this.view(shipping.id, tenantId);
    return { ...view, warnings };
  }

  /**
   * Regresa cantidad (UOM base) a los lotes que surtieron la línea, del más reciente al más viejo.
   * Baja la asignación y escribe sale_reversal en el kardex.
   */
  private async returnToBatches(
    manager: EntityManager,
    tenantId: string,
    detail: SalesOrderDetail,
    quantityBase: number,
    userId: string,
    folio: string | null,
    salesOrderId: string,
    notes: string,
  ): Promise<BatchPortion[]> {
    let remaining = parseFloat(quantityBase.toFixed(3));
    const portions: BatchPortion[] = [];
    const allocations = await manager.find(SalesOrderBatchAllocation, {
      where: { sales_order_detail_id: detail.id, delivered_at: IsNull() },
      order: { created_at: 'DESC' },
    });
    const unitPrice = parseFloat(String(detail.unit_price ?? 0));
    const discountUnit = parseFloat(String(detail.discount_unit ?? 0));
    const saleUnit = Number.isFinite(unitPrice)
      ? roundStockMoney(Math.max(0, unitPrice - (Number.isFinite(discountUnit) ? discountUnit : 0)))
      : null;

    for (const alloc of allocations) {
      if (remaining <= QTY_EPSILON) break;
      const allocated = parseFloat(String(alloc.quantity_allocated ?? 0));
      if (allocated <= 0) continue;
      const take = parseFloat(Math.min(allocated, remaining).toFixed(3));
      const batch = await manager.findOne(InventoryBatch, {
        where: { id: alloc.inventory_batch_id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!batch || batch.tenant_id !== tenantId) continue;

      batch.available_quantity = parseFloat(
        (parseFloat(String(batch.available_quantity)) + take).toFixed(3),
      ) as any;
      await manager.save(InventoryBatch, batch);

      const left = parseFloat((allocated - take).toFixed(3));
      if (left <= QTY_EPSILON) {
        await manager.delete(SalesOrderBatchAllocation, alloc.id);
      } else {
        await manager.update(SalesOrderBatchAllocation, { id: alloc.id }, { quantity_allocated: left });
      }

      const valuation = await this.stockLedgerValuation.resolveFromBatchId(
        tenantId,
        batch.id,
        manager,
      );
      await this.stockLedger.append(
        {
          tenantId,
          productId: batch.product_id,
          warehouseId: batch.warehouse_id,
          uomId: batch.uom_id,
          inventoryBatchId: batch.id,
          movementType: InventoryStockLedgerMovementType.SALE_REVERSAL,
          quantityDelta: take,
          unitCostMxn: valuation.unitCostMxn,
          unitSalePriceMxn: saleUnit,
          occurredAt: new Date(),
          referenceType: STOCK_LEDGER_REFERENCE.SALES_ORDER,
          referenceId: salesOrderId,
          referenceFolio: folio,
          createdBy: userId,
          notes,
        },
        manager,
      );
      portions.push({ batchId: batch.id, quantityBase: take });
      remaining = parseFloat((remaining - take).toFixed(3));
    }
    return portions;
  }

  // ---------------------------------------------------------------- Apoyo

  private async getOpenShipping(id: string, tenantId: string): Promise<Shipping> {
    const shipping = await this.shippingRepo.findOne({ where: { id, tenant_id: tenantId } });
    if (!shipping) throw new NotFoundException('Envío no encontrado');
    if (!ACTIVE_SHIPPING_STATUSES.includes(shipping.status)) {
      throw new BadRequestException(`El envío está ${shipping.status}; ya no se puede modificar`);
    }
    return shipping;
  }

  private async goodsDetails(manager: EntityManager, stop: ShippingStop) {
    const redelivery = stop.redelivery_id
      ? (await redeliveriesById(manager, [stop.redelivery_id])).get(stop.redelivery_id) ?? { lines: [] }
      : null;
    const details = applyRedelivery(
      await manager.find(SalesOrderDetail, {
        where: { sales_order_id: stop.sales_order_id },
        relations: ['product'],
      }),
      redelivery,
    );
    return details.filter((d) => d.product?.item_kind !== ProductItemKind.Service);
  }

  /** Unidad de venta → unidad base de la línea. */
  private baseFactor(detail: SalesOrderDetail): number {
    const qty = parseFloat(String(detail.quantity ?? 0));
    const base = parseFloat(String(detail.quantity_base_uom ?? 0));
    if (qty > 0 && base > 0) return base / qty;
    return 1;
  }

  private label(detail: SalesOrderDetail): string {
    return detail.custom_description?.trim() || detail.product?.name || 'Producto';
  }
}
