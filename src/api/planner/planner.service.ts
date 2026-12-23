import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { UpdatePlannerPlacementsDto } from './dto/update-planner-placements.dto';
import { CreatePlannerShipmentDto, UpdatePlannerShipmentDto } from './dto/planner-shipment.dto';
import { ControlDeskSettingsService } from '../realtime/control-desk-settings.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { ShippingsService } from '../shippings/shippings.service';
import {
  PLANNER_ELIGIBLE_STATUSES,
  PlannerCard,
  PlannerInvoiceSummary,
  PlannerShipmentCard,
  PlannerWeekBucket,
  bucketPlannerWeek,
  isRealIsoDate,
  todayInTimeZone,
  weekDaysFrom,
} from './planner-week.util';

interface PlannerSqlRow {
  sales_order_id: string;
  folio: string;
  customer_id: number | string;
  customer_name: string | null;
  city: string | null;
  general_status: string;
  tentative_date: string | Date | null;
  route_code: string | null;
  route_name: string | null;
  sort_order: number | string | null;
  planned_date: string | Date | null;
  has_placement: number | boolean | null;
  planner_shipment_id: string | null;
  delivery_time?: string | null;
  created_at?: string | null;
}

interface PlannerShipmentRow {
  id: string;
  planned_date: string | Date;
  name: string | null;
  sort_order: number | string;
  billing_branch_id: string | null;
  truck_id: string | null;
  truck_name: string | null;
  driver_id: string | null;
  driver_name: string | null;
  shipping_id: string | null;
  shipping_status: string | null;
  shipping_folio?: string | null;
  truck_code?: string | null;
  truck_plain_name?: string | null;
  driver_first_name?: string | null;
  driver_last_name?: string | null;
}

@Injectable()
export class PlannerService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly settings: ControlDeskSettingsService,
    private readonly realtime: RealtimeGateway,
    private readonly shippings: ShippingsService,
  ) {}

  /** Semana del planificador. Con `billingBranchId` solo órdenes y envíos de esa sucursal. */
  async getWeek(tenantId: string, from?: string, billingBranchId?: string): Promise<PlannerWeekBucket> {
    const anchor = this.anchorDate(from);
    const days = weekDaysFrom(anchor);
    const branch = billingBranchId || null;
    const rows = await this.dataSource.query(WEEK_SQL, [
      tenantId,
      days[0],
      days[6],
      branch,
      branch,
    ]);
    const cards: PlannerCard[] = rows.map((row: PlannerSqlRow) => this.toCard(row));
    await this.detachStockShort(tenantId, cards);
    await this.attachInvoices(tenantId, cards);
    const bucket = bucketPlannerWeek(cards, days);
    const { planner_shipments } = await this.settings.get(tenantId);
    bucket.shipments_enabled = planner_shipments;
    if (planner_shipments) {
      let shipments = await this.listShipments(this.dataSource.manager, tenantId, days[0], days[6], branch);
      // Envíos con unidad y chofer que aún no tienen viaje (creados antes de este cambio): se crea ahora.
      const missing = shipments.filter((item) => !item.shipping_id && item.truck_id && item.driver_id);
      if (missing.length) {
        for (const item of missing) {
          const [row]: { created_by: string | null }[] = await this.dataSource.query(
            `SELECT created_by FROM planner_shipments WHERE id = ? AND tenant_id = ?`,
            [item.id, tenantId],
          );
          try {
            await this.ensureShipping(tenantId, row?.created_by ?? null, item.id);
          } catch {
            // Si no se puede (sucursal, orden en otro viaje), queda como envío sin viaje.
          }
        }
        shipments = await this.listShipments(this.dataSource.manager, tenantId, days[0], days[6], branch);
      }
      for (const day of bucket.days) {
        day.shipments = shipments.filter((item) => item.planned_date === day.date);
      }
    }
    return bucket;
  }

  /** Nuevo envío planeado en un día. Con unidad y chofer se crea de una vez el viaje (Creado) en Viajes. */
  async createShipment(
    tenantId: string,
    userId: string,
    dto: CreatePlannerShipmentDto,
  ): Promise<PlannerShipmentCard> {
    await this.assertShipmentsEnabled(tenantId);
    if (!isRealIsoDate(dto.planned_date)) {
      throw new BadRequestException('La fecha del envío no es válida.');
    }
    await this.assertCrew(tenantId, dto.truck_id, dto.driver_id);
    const [{ next }] = await this.dataSource.query(
      `SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM planner_shipments WHERE tenant_id = ? AND planned_date = ? AND billing_branch_id <=> ?`,
      [tenantId, dto.planned_date, dto.billing_branch_id ?? null],
    );
    const id: string = (await this.dataSource.query(`SELECT UUID() AS id`))[0].id;
    await this.dataSource.query(
      `
      INSERT INTO planner_shipments (
        id, tenant_id, billing_branch_id, planned_date, name, truck_id, driver_id,
        sort_order, created_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `,
      [
        id,
        tenantId,
        dto.billing_branch_id ?? null,
        dto.planned_date,
        dto.name?.trim() || null,
        dto.truck_id ?? null,
        dto.driver_id ?? null,
        Number(next) || 0,
        userId,
      ],
    );
    await this.ensureShipping(tenantId, userId, id);
    this.notify(tenantId);
    return this.getShipmentOrFail(this.dataSource.manager, tenantId, id);
  }

  /**
   * Viaje real del envío planeado: lo crea si ya tiene unidad y chofer y deja sus
   * paradas igual a las órdenes acomodadas (en el mismo orden).
   */
  private async ensureShipping(tenantId: string, userId: string | null, plannerShipmentId: string): Promise<void> {
    let shipment = await this.getShipmentOrFail(this.dataSource.manager, tenantId, plannerShipmentId);
    if (!shipment.shipping_id) {
      if (!shipment.truck_id || !shipment.driver_id || !userId) return;
      const shippingId = await this.shippings.createPlanned(
        {
          shipping_date: shipment.planned_date,
          truck_id: shipment.truck_id,
          driver_id: shipment.driver_id,
          billing_branch_id: shipment.billing_branch_id,
          notes: shipment.name ? `Envío planeado: ${shipment.name}` : null,
        },
        tenantId,
        userId,
      );
      await this.dataSource.query(
        `UPDATE planner_shipments SET shipping_id = ?, updated_at = NOW() WHERE id = ? AND tenant_id = ?`,
        [shippingId, plannerShipmentId, tenantId],
      );
      shipment = { ...shipment, shipping_id: shippingId };
    }
    const rows: { sales_order_id: string }[] = await this.dataSource.query(
      `SELECT sales_order_id FROM planner_placements WHERE tenant_id = ? AND planner_shipment_id = ? ORDER BY sort_order, created_at`,
      [tenantId, plannerShipmentId],
    );
    await this.shippings.syncPlannedStops(
      shipment.shipping_id!,
      rows.map((row) => row.sales_order_id),
      tenantId,
    );
  }

  async updateShipment(
    tenantId: string,
    id: string,
    dto: UpdatePlannerShipmentDto,
    userId: string | null = null,
  ): Promise<PlannerShipmentCard> {
    const current = await this.getShipmentOrFail(this.dataSource.manager, tenantId, id);
    if (dto.planned_date !== undefined) {
      if (!isRealIsoDate(dto.planned_date)) {
        throw new BadRequestException('La fecha del envío no es válida.');
      }
      if (current.shipping_id && dto.planned_date !== current.planned_date) {
        await this.shippings.setPlannedDate(current.shipping_id, dto.planned_date, tenantId);
      }
    }
    // Viaje ya creado: cambiar unidad o chofer lo cambia en Viajes (no se puede dejar vacío).
    if (current.shipping_id && (dto.truck_id !== undefined || dto.driver_id !== undefined)) {
      const truckId = dto.truck_id === undefined ? current.truck_id : dto.truck_id;
      const driverId = dto.driver_id === undefined ? current.driver_id : dto.driver_id;
      if (!truckId || !driverId) {
        throw new BadRequestException('El viaje ya está creado: elige unidad y chofer.');
      }
      if (truckId !== current.truck_id || driverId !== current.driver_id) {
        await this.shippings.updateCrew(current.shipping_id, { truck_id: truckId, driver_id: driverId }, tenantId);
      }
    }
    await this.assertCrew(tenantId, dto.truck_id, dto.driver_id);
    const sets: string[] = [];
    const params: unknown[] = [];
    if (dto.planned_date !== undefined) {
      sets.push('planned_date = ?');
      params.push(dto.planned_date);
    }
    if (dto.name !== undefined) {
      sets.push('name = ?');
      params.push(dto.name?.trim() || null);
    }
    if (dto.truck_id !== undefined) {
      sets.push('truck_id = ?');
      params.push(dto.truck_id || null);
    }
    if (dto.driver_id !== undefined) {
      sets.push('driver_id = ?');
      params.push(dto.driver_id || null);
    }
    if (sets.length) {
      await this.dataSource.transaction(async (manager) => {
        await manager.query(
          `UPDATE planner_shipments SET ${sets.join(', ')}, updated_at = NOW() WHERE id = ? AND tenant_id = ?`,
          [...params, id, tenantId],
        );
        // Las órdenes del envío se mueven con él.
        if (dto.planned_date !== undefined) {
          await manager.query(
            `UPDATE planner_placements SET planned_date = ? WHERE tenant_id = ? AND planner_shipment_id = ?`,
            [dto.planned_date, tenantId, id],
          );
        }
      });
      await this.ensureShipping(tenantId, userId, id);
      this.notify(tenantId);
    }
    return this.getShipmentOrFail(this.dataSource.manager, tenantId, id);
  }

  /** Borra el envío planeado; sus órdenes quedan sueltas en el mismo día. */
  async deleteShipment(tenantId: string, id: string, userId: string): Promise<{ deleted: true }> {
    const current = await this.getShipmentOrFail(this.dataSource.manager, tenantId, id);
    if (current.shipping_id) {
      if (current.shipping_status !== 'Creado') {
        throw new BadRequestException('El viaje ya inició; ciérralo desde Viajes.');
      }
      if (await this.shippings.hasLoadedStops(current.shipping_id, tenantId)) {
        throw new BadRequestException('El viaje ya tiene órdenes cargadas en la unidad; cancélalo desde Viajes.');
      }
      // El viaje queda Cancelado en Viajes (historial); sus órdenes no cambian de estatus.
      await this.shippings.updateStatus(current.shipping_id, { status: 'Cancelado' } as never, tenantId, userId);
    }
    await this.dataSource.transaction(async (manager) => {
      await manager.query(
        `UPDATE planner_placements SET planner_shipment_id = NULL WHERE tenant_id = ? AND planner_shipment_id = ?`,
        [tenantId, id],
      );
      await manager.query(`DELETE FROM planner_shipments WHERE id = ? AND tenant_id = ?`, [id, tenantId]);
    });
    this.notify(tenantId);
    return { deleted: true };
  }

  /** Envíos planeados de un rango (también lo usa Mesa de Control). */
  async listShipments(
    manager: EntityManager,
    tenantId: string,
    from: string,
    to: string,
    billingBranchId: string | null = null,
  ): Promise<PlannerShipmentCard[]> {
    // Sin sucursal: todos. Con sucursal: los de esa sucursal y los viejos sin sucursal.
    const rows: PlannerShipmentRow[] = await manager.query(
      `${SHIPMENT_SQL} WHERE ps.tenant_id = ? AND ps.planned_date BETWEEN ? AND ?
         AND (? IS NULL OR ps.billing_branch_id IS NULL OR ps.billing_branch_id = ?)
       ORDER BY ps.planned_date, ps.sort_order, ps.created_at`,
      [tenantId, from, to, billingBranchId, billingBranchId],
    );
    return rows.map((row) => toPlannerShipment(row));
  }

  async getShipmentOrFail(
    manager: EntityManager,
    tenantId: string,
    id: string,
  ): Promise<PlannerShipmentCard> {
    const rows: PlannerShipmentRow[] = await manager.query(
      `${SHIPMENT_SQL} WHERE ps.tenant_id = ? AND ps.id = ? LIMIT 1`,
      [tenantId, id],
    );
    if (!rows.length) throw new NotFoundException('No encontramos el envío planeado.');
    return toPlannerShipment(rows[0]);
  }

  private async assertShipmentsEnabled(tenantId: string): Promise<void> {
    const { planner_shipments } = await this.settings.get(tenantId);
    if (!planner_shipments) {
      throw new BadRequestException('Los envíos del planificador no están activos en esta organización.');
    }
  }

  private async assertCrew(tenantId: string, truckId?: string | null, driverId?: string | null) {
    if (truckId) {
      const rows = await this.dataSource.query(
        `SELECT id FROM trucks WHERE id = ? AND tenant_id = ? LIMIT 1`,
        [truckId, tenantId],
      );
      if (!rows.length) throw new BadRequestException('La unidad no existe.');
    }
    if (driverId) {
      const rows = await this.dataSource.query(
        `SELECT id FROM users WHERE id = ? AND tenant_id = ? LIMIT 1`,
        [driverId, tenantId],
      );
      if (!rows.length) throw new BadRequestException('El chofer no existe.');
    }
  }

  private notify(tenantId: string): void {
    this.realtime.emitToTenant(tenantId, 'control-desk:changed', { source: 'planner' });
  }

  /**
   * Guarda el día y el orden de armado.
   * La fecha tentativa de la orden no se modifica.
   */
  async savePlacements(
    tenantId: string,
    dto: UpdatePlannerPlacementsDto,
    userId: string | null = null,
  ): Promise<{ updated: number }> {
    const ids = dto.placements.map((item) => item.sales_order_id);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('La orden viene repetida.');
    }

    const placeholders = ids.map(() => '?').join(', ');
    // Envíos donde estaban las órdenes antes del cambio (para quitarlas de su viaje).
    const before: { planner_shipment_id: string | null }[] = await this.dataSource.query(
      `SELECT DISTINCT planner_shipment_id FROM planner_placements WHERE tenant_id = ? AND sales_order_id IN (${placeholders}) AND planner_shipment_id IS NOT NULL`,
      [tenantId, ...ids],
    );
    await this.dataSource.transaction(async (manager) => {
      const orders: {
        id: string;
        for_shipping: number | boolean;
        general_status: string;
        billing_branch_id: string | null;
      }[] =
        await manager.query(
          `
          SELECT id, for_shipping, general_status, billing_branch_id
          FROM inv_s_sales_orders
          WHERE tenant_id = ? AND id IN (${placeholders})
          `,
          [tenantId, ...ids],
        );
      const byId = new Map(orders.map((order) => [order.id, order]));
      for (const item of dto.placements) {
        const order = byId.get(item.sales_order_id);
        if (!order) {
          throw new BadRequestException('No encontramos la orden.');
        }
        const ships = Number(order.for_shipping) === 1;
        const eligible = (PLANNER_ELIGIBLE_STATUSES as readonly string[]).includes(
          order.general_status,
        );
        if (!ships || !eligible) {
          throw new BadRequestException('La orden ya no se puede acomodar en el planificador.');
        }
        if (item.planner_shipment_id && order.general_status === 'Creada') {
          throw new BadRequestException(
            'La orden no tiene inventario suficiente (Creada): no puede ir en un envío.',
          );
        }
        if (item.planned_date && !isRealIsoDate(item.planned_date)) {
          throw new BadRequestException('La fecha del día no es válida.');
        }
      }

      // Envíos planeados: el día de la orden es el del envío.
      const shipmentIds = [
        ...new Set(
          dto.placements
            .map((item) => item.planner_shipment_id)
            .filter((id): id is string => !!id),
        ),
      ];
      const shipmentDates = new Map<string, string>();
      if (shipmentIds.length) {
        const rows: { id: string; planned_date: string | Date; billing_branch_id: string | null }[] =
          await manager.query(
            `SELECT id, planned_date, billing_branch_id FROM planner_shipments WHERE tenant_id = ? AND id IN (${shipmentIds.map(() => '?').join(', ')})`,
            [tenantId, ...shipmentIds],
          );
        const shipmentBranch = new Map<string, string | null>();
        for (const row of rows) {
          shipmentDates.set(row.id, asIsoDate(row.planned_date) ?? '');
          shipmentBranch.set(row.id, row.billing_branch_id);
        }
        if (shipmentDates.size !== shipmentIds.length) {
          throw new BadRequestException('No encontramos el envío planeado.');
        }
        // Un envío solo lleva órdenes de su sucursal.
        for (const item of dto.placements) {
          if (!item.planner_shipment_id) continue;
          const shipBranch = shipmentBranch.get(item.planner_shipment_id);
          const orderBranch = byId.get(item.sales_order_id)?.billing_branch_id ?? null;
          if (shipBranch && orderBranch && shipBranch !== orderBranch) {
            throw new BadRequestException('La orden es de otra sucursal que el envío.');
          }
        }
      }

      for (const item of dto.placements) {
        const shipmentId = item.planner_shipment_id || null;
        const plannedDate = shipmentId
          ? shipmentDates.get(shipmentId) ?? null
          : item.planned_date ?? null;
        await manager.query(
          `
          INSERT INTO planner_placements (
            id, tenant_id, sales_order_id, planned_date, sort_order, planner_shipment_id, created_at, updated_at
          ) VALUES (UUID(), ?, ?, ?, ?, ?, NOW(), NOW())
          ON DUPLICATE KEY UPDATE
            planned_date = VALUES(planned_date),
            sort_order = VALUES(sort_order),
            planner_shipment_id = VALUES(planner_shipment_id),
            updated_at = NOW()
          `,
          [
            tenantId,
            item.sales_order_id,
            plannedDate,
            item.sort_order,
            plannedDate ? shipmentId : null,
          ],
        );
      }
    });
    const touched = new Set<string>([
      ...before.map((row) => row.planner_shipment_id as string),
      ...dto.placements.map((item) => item.planner_shipment_id).filter((id): id is string => !!id),
    ]);
    for (const shipmentId of touched) {
      await this.ensureShipping(tenantId, userId, shipmentId);
    }
    this.notify(tenantId);

    return { updated: dto.placements.length };
  }

  private anchorDate(from?: string): string {
    if (!from) return todayInTimeZone(new Date());
    if (!isRealIsoDate(from)) {
      throw new BadRequestException('La fecha de la semana no es válida.');
    }
    return from;
  }

  /** Marca las órdenes facturadas (factura timbrada, no nota de crédito) con el resumen de la más reciente. */
  private async attachInvoices(tenantId: string, cards: PlannerCard[]): Promise<void> {
    if (!cards.length) return;
    const ids = cards.map((card) => card.sales_order_id);
    const rows: Array<{
      source_id: string;
      series: string | null;
      folio: string | null;
      uuid: string | null;
      total: string | number;
      currency: string | null;
      stamped_at: Date | string | null;
      receptor_nombre: string | null;
    }> = await this.dataSource.query(
      `SELECT source_id, series, folio, uuid, total, currency, stamped_at, receptor_nombre
         FROM electronic_invoices
        WHERE tenant_id = ?
          AND source_module = 'sales_orders'
          AND source_id IN (${ids.map(() => '?').join(', ')})
          AND stamp_status IN ('stamped', 'cancel_pending', 'cancel_error')
          AND invoice_role <> 'credit_note'
        UNION ALL
       SELECT eio.sales_order_id, ei.series, ei.folio, ei.uuid, ei.total, ei.currency, ei.stamped_at, ei.receptor_nombre
         FROM electronic_invoice_orders eio
         JOIN electronic_invoices ei ON ei.id = eio.electronic_invoice_id AND ei.source_id <> eio.sales_order_id
        WHERE eio.tenant_id = ?
          AND eio.sales_order_id IN (${ids.map(() => '?').join(', ')})
          AND ei.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error')
        ORDER BY stamped_at DESC`,
      [tenantId, ...ids, tenantId, ...ids],
    );
    const byOrder = new Map<string, PlannerInvoiceSummary>();
    for (const row of rows) {
      const current = byOrder.get(row.source_id);
      if (current) {
        current.count += 1;
        continue;
      }
      byOrder.set(row.source_id, {
        series: blankToNull(row.series),
        folio: blankToNull(row.folio),
        uuid: blankToNull(row.uuid),
        total: Number(row.total) || 0,
        currency: row.currency || 'MXN',
        stamped_at: row.stamped_at ? new Date(row.stamped_at).toISOString() : null,
        receptor: blankToNull(row.receptor_nombre),
        count: 1,
      });
    }
    for (const card of cards) {
      card.invoice = byOrder.get(card.sales_order_id) ?? null;
    }
  }

  /**
   * Una orden en Creada no tiene inventario suficiente: no puede ir en un envío.
   * Si quedó en uno (p. ej. se deseleccionó), se saca del envío y de su viaje; se queda en su día
   * con el aviso «Sin inventario».
   */
  private async detachStockShort(tenantId: string, cards: PlannerCard[]): Promise<void> {
    const stuck = cards.filter((card) => card.stock_short && card.planner_shipment_id);
    if (!stuck.length) return;
    const shipmentIds = [...new Set(stuck.map((card) => card.planner_shipment_id as string))];
    await this.dataSource.query(
      `UPDATE planner_placements SET planner_shipment_id = NULL, updated_at = NOW()
       WHERE tenant_id = ? AND sales_order_id IN (${stuck.map(() => '?').join(', ')})`,
      [tenantId, ...stuck.map((card) => card.sales_order_id)],
    );
    for (const card of stuck) card.planner_shipment_id = null;
    for (const shipmentId of shipmentIds) {
      try {
        await this.ensureShipping(tenantId, null, shipmentId);
      } catch {
        // Si el viaje ya no se puede tocar (en ruta), el planificador igual la muestra fuera.
      }
    }
  }

  private toCard(row: PlannerSqlRow): PlannerCard {
    return {
      sales_order_id: row.sales_order_id,
      folio: row.folio,
      customer_id: Number(row.customer_id),
      customer_name: (row.customer_name || row.folio || '').trim(),
      city: blankToNull(row.city),
      general_status: row.general_status,
      tentative_date: asIsoDate(row.tentative_date),
      route_code: blankToNull(row.route_code),
      route_name: blankToNull(row.route_name),
      sort_order: row.sort_order == null || row.sort_order === '' ? null : Number(row.sort_order),
      planned_date: asIsoDate(row.planned_date),
      has_placement: Number(row.has_placement) === 1 || row.has_placement === true,
      planner_shipment_id: row.planner_shipment_id ?? null,
      delivery_time: blankToNull(row.delivery_time ?? null),
      created_at: blankToNull(row.created_at ?? null),
      stock_short: row.general_status === 'Creada',
    };
  }
}

function blankToNull(value: string | null | undefined): string | null {
  const text = value?.trim();
  return text ? text : null;
}

function asIsoDate(value: string | Date | null | undefined): string | null {
  if (value == null || value === '') return null;
  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  const text = String(value).slice(0, 10);
  return isRealIsoDate(text) ? text : null;
}

const WEEK_SQL = `
  SELECT
    so.id AS sales_order_id,
    CONCAT(so.folio, COALESCE((
      SELECT CONCAT('-R', rd.number) FROM sales_order_redeliveries rd
       WHERE rd.sales_order_id = so.id AND rd.status = 'open' LIMIT 1), '')) AS folio,
    so.customer_id,
    so.general_status,
    COALESCE(
      NULLIF(TRIM(CONCAT_WS(' ', c.name, c.lastname)), ''),
      NULLIF(c.company_name, ''),
      NULLIF(so.walk_in_name, ''),
      so.folio
    ) AS customer_name,
    COALESCE(
      (
        SELECT ca.city
        FROM customer_addresses ca
        WHERE ca.customer_id = c.id
          AND ca.tenant_id = so.tenant_id
          AND ca.status = 1
          AND ca.type = 'shipping'
        ORDER BY ca.is_primary DESC, ca.id
        LIMIT 1
      ),
      (
        SELECT ca.city
        FROM customer_addresses ca
        WHERE ca.customer_id = c.id
          AND ca.tenant_id = so.tenant_id
          AND ca.status = 1
          AND ca.is_primary = 1
        ORDER BY ca.id
        LIMIT 1
      ),
      NULLIF(c.fiscal_city, '')
    ) AS city,
    DATE_FORMAT(COALESCE(so.estimated_delivery_date, so.expected_delivery_date), '%Y-%m-%d') AS tentative_date,
    DATE_FORMAT(pp.planned_date, '%Y-%m-%d') AS planned_date,
    pp.sort_order,
    pp.planner_shipment_id,
    TIME_FORMAT(so.expected_delivery_time, '%H:%i') AS delivery_time,
    DATE_FORMAT(so.created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at,
    (pp.id IS NOT NULL) AS has_placement,
    lr.code AS route_code,
    lr.name AS route_name
  FROM inv_s_sales_orders so
  INNER JOIN customers c ON c.id = so.customer_id
  LEFT JOIN planner_placements pp
    ON pp.sales_order_id = so.id AND pp.tenant_id = so.tenant_id
  LEFT JOIN logistics_routes lr
    ON lr.id = COALESCE(so.route_id, c.default_route_id) AND lr.tenant_id = so.tenant_id
  WHERE so.tenant_id = ?
    AND so.for_shipping = 1
    AND so.general_status IN ('Creada', 'Reservada', 'En Selección', 'Lista para entrega', 'Lista para envío', 'En cola', 'En Camino', 'En camión')
    AND (
      pp.sales_order_id IS NULL
      OR pp.planned_date IS NULL
      OR pp.planned_date BETWEEN ? AND ?
    )
    AND (? IS NULL OR so.billing_branch_id = ?)
`;

/** Fila de planner_shipments → tarjeta (la usa también Mesa de Control). */
export function toPlannerShipment(row: PlannerShipmentRow): PlannerShipmentCard {
  return {
    id: row.id,
    planned_date: asIsoDate(row.planned_date) ?? '',
    name: blankToNull(row.name),
    sort_order: Number(row.sort_order) || 0,
    billing_branch_id: row.billing_branch_id,
    truck_id: row.truck_id,
    truck_name: blankToNull(row.truck_name),
    truck_label: blankToNull(row.truck_code) ?? blankToNull(row.truck_plain_name) ?? blankToNull(row.truck_name),
    driver_id: row.driver_id,
    driver_name: blankToNull(row.driver_name),
    driver_short:
      blankToNull(
        [blankToNull(row.driver_first_name)?.split(/\s+/)[0], blankToNull(row.driver_last_name)?.split(/\s+/)[0]]
          .filter(Boolean)
          .join(' '),
      ) ?? blankToNull(row.driver_name),
    shipping_id: row.shipping_id,
    shipping_status: row.shipping_status,
    shipping_folio: row.shipping_folio ?? null,
  };
}

export const SHIPMENT_SQL = `
  SELECT
    ps.id,
    DATE_FORMAT(ps.planned_date, '%Y-%m-%d') AS planned_date,
    ps.name,
    ps.sort_order,
    ps.billing_branch_id,
    ps.truck_id,
    COALESCE(NULLIF(TRIM(CONCAT_WS(' ', t.name, NULLIF(t.placa, ''))), ''), t.code) AS truck_name,
    t.code AS truck_code,
    t.name AS truck_plain_name,
    u.first_name AS driver_first_name,
    u.last_name AS driver_last_name,
    ps.driver_id,
    NULLIF(TRIM(CONCAT_WS(' ', u.first_name, u.last_name)), '') AS driver_name,
    ps.shipping_id,
    sh.status AS shipping_status,
    sh.folio AS shipping_folio
  FROM planner_shipments ps
  LEFT JOIN trucks t ON t.id = ps.truck_id
  LEFT JOIN users u ON u.id = ps.driver_id
  LEFT JOIN shippings sh ON sh.id = ps.shipping_id
`;
