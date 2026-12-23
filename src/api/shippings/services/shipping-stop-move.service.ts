import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { ACTIVE_SHIPPING_STATUSES, Shipping } from '../../../entities/logistics/shipping.entity';
import { ShippingStop } from '../../../entities/logistics/shipping-stop.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import {
  SALES_ORDER_STATUS_READY_TO_SHIP,
  isOnTruckStatus,
} from '../../sales-orders/sales-order-desk-status';
import { MoveShippingStopDto } from '../dto/shipping.dto';
import { ShippingsService } from '../shippings.service';
import { DriverNoticesService } from './driver-notices.service';
import { ShippingDeliveryService } from './shipping-delivery.service';

/**
 * Logística quita una orden de un viaje (Creado o En Ruta) y la pasa a otro o la deja libre.
 * Solo si el chofer no la ha empezado ni reportado. Avisa a los choferes de los dos viajes.
 */
@Injectable()
export class ShippingStopMoveService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly shippings: ShippingsService,
    private readonly notices: DriverNoticesService,
    private readonly delivery: ShippingDeliveryService,
  ) {}

  async move(
    shippingId: string,
    salesOrderId: string,
    dto: MoveShippingStopDto,
    tenantId: string,
    userId: string,
  ) {
    const targetId = dto.target_shipping_id || null;
    if (targetId === shippingId) {
      throw new BadRequestException('La orden ya va en ese viaje');
    }

    const moved = await this.dataSource.transaction(async (manager) => {
      // Se bloquean siempre en el mismo orden para que dos cambios cruzados no se traben.
      const trips = new Map<string, Shipping>();
      for (const id of [shippingId, targetId].filter((v): v is string => !!v).sort()) {
        const trip = await manager.findOne(Shipping, {
          where: { id, tenant_id: tenantId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!trip) throw new NotFoundException('Viaje no encontrado');
        trips.set(id, trip);
      }
      const source = trips.get(shippingId)!;
      const target = targetId ? trips.get(targetId)! : null;
      this.assertOpen(source);
      if (target) {
        this.assertOpen(target);
        if (target.origin_billing_branch_id !== source.origin_billing_branch_id) {
          throw new BadRequestException('Los dos viajes deben salir de la misma sucursal');
        }
      }

      const stop = await manager.findOne(ShippingStop, {
        where: { shipping_id: source.id, sales_order_id: salesOrderId, tenant_id: tenantId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!stop) throw new NotFoundException('La orden ya no va en este viaje');
      if (stop.delivery_status || stop.approved_status) {
        throw new BadRequestException('El chofer ya reportó esta orden; no se puede cambiar de viaje');
      }
      if (stop.delivery_started_at) {
        throw new BadRequestException('El chofer está entregando esta orden en este momento');
      }
      const order = await manager.findOne(SalesOrder, {
        where: { id: salesOrderId, tenant_id: tenantId },
      });
      if (!order) throw new NotFoundException('Orden no encontrada');
      const loaded = isOnTruckStatus(order.general_status);
      if (target?.status === 'En Ruta' && !loaded) {
        throw new BadRequestException(
          'La orden todavía no está cargada; no se puede pasar a un viaje que ya va en ruta',
        );
      }

      if (target) {
        const last = await manager.findOne(ShippingStop, {
          where: { shipping_id: target.id, tenant_id: tenantId },
          order: { stop_sequence: 'DESC' },
        });
        await manager.update(
          ShippingStop,
          { id: stop.id },
          { shipping_id: target.id, stop_sequence: (last?.stop_sequence ?? 0) + 1 },
        );
      } else {
        await manager.delete(ShippingStop, { id: stop.id });
        if (loaded) {
          await manager.update(
            SalesOrder,
            { id: order.id, tenant_id: tenantId },
            {
              general_status:
                order.corroborated_at || order.requires_selection_assembly
                  ? SALES_ORDER_STATUS_READY_TO_SHIP
                  : 'Surtida',
              updated_by: userId,
            },
          );
        }
      }
      await this.resequence(manager, tenantId, source.id);
      await this.syncPlanner(manager, tenantId, salesOrderId, target);
      for (const trip of [source, target]) {
        // La carta porte de demo ya no corresponde a la carga; la real impide el cambio (assertOpen).
        if (trip?.carta_porte_environment === 'demo') {
          await manager.update(
            Shipping,
            { id: trip.id },
            {
              carta_porte_uuid: null,
              carta_porte_idccp: null,
              carta_porte_xml: null,
              carta_porte_stamped_at: null,
              carta_porte_error: null,
              carta_porte_peso_kg: null,
              carta_porte_environment: null,
            },
          );
        }
      }
      return { source, target, folio: order.folio, loaded };
    });

    await this.shippings.recalculateDistance(shippingId, tenantId);
    if (targetId) await this.shippings.recalculateDistance(targetId, tenantId);
    await this.notifyDrivers(moved, salesOrderId, tenantId, userId);
    for (const id of [shippingId, targetId]) {
      if (id) {
        await this.delivery.emitChange(tenantId, id, {
          sales_order_id: salesOrderId,
          moved: true,
          source: 'logistics',
        });
      }
    }
    return this.shippings.findOne(shippingId, tenantId);
  }

  private assertOpen(trip: Shipping): void {
    const name = trip.folio ?? 'El viaje';
    if (!ACTIVE_SHIPPING_STATUSES.includes(trip.status)) {
      throw new BadRequestException(`${name} está ${trip.status}; ya no se puede cambiar`);
    }
    if (trip.return_started_at) {
      throw new BadRequestException(`${name} ya está en retorno de unidad`);
    }
    if (trip.carta_porte_uuid && trip.carta_porte_environment !== 'demo') {
      throw new BadRequestException(
        `${name} ya tiene carta porte timbrada; sus órdenes no se pueden cambiar`,
      );
    }
  }

  private async resequence(manager: EntityManager, tenantId: string, shippingId: string) {
    const stops = await manager.find(ShippingStop, {
      where: { shipping_id: shippingId, tenant_id: tenantId },
      order: { stop_sequence: 'ASC' },
    });
    for (const [index, stop] of stops.entries()) {
      if (stop.stop_sequence !== index + 1) {
        await manager.update(ShippingStop, { id: stop.id }, { stop_sequence: index + 1 });
      }
    }
  }

  /** El Planificador debe decir lo mismo; si no, al reacomodar regresaría la orden al viaje anterior. */
  private async syncPlanner(
    manager: EntityManager,
    tenantId: string,
    salesOrderId: string,
    target: Shipping | null,
  ) {
    if (!target) {
      await manager.query(
        `UPDATE planner_placements SET planner_shipment_id = NULL WHERE tenant_id = ? AND sales_order_id = ?`,
        [tenantId, salesOrderId],
      );
      return;
    }
    const [planned]: { id: string; planned_date: string }[] = await manager.query(
      `SELECT id, DATE_FORMAT(planned_date, '%Y-%m-%d') AS planned_date
         FROM planner_shipments WHERE tenant_id = ? AND shipping_id = ? LIMIT 1`,
      [tenantId, target.id],
    );
    if (!planned) {
      await manager.query(
        `UPDATE planner_placements SET planner_shipment_id = NULL WHERE tenant_id = ? AND sales_order_id = ?`,
        [tenantId, salesOrderId],
      );
      return;
    }
    const [{ next }]: { next: number }[] = await manager.query(
      `SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM planner_placements WHERE tenant_id = ? AND planner_shipment_id = ?`,
      [tenantId, planned.id],
    );
    await manager.query(
      `INSERT INTO planner_placements (id, tenant_id, sales_order_id, planned_date, sort_order, planner_shipment_id)
       VALUES (UUID(), ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE planned_date = VALUES(planned_date), sort_order = VALUES(sort_order),
         planner_shipment_id = VALUES(planner_shipment_id)`,
      [tenantId, salesOrderId, planned.planned_date, Number(next) || 0, planned.id],
    );
  }

  private async notifyDrivers(
    moved: { source: Shipping; target: Shipping | null; folio: string | null; loaded: boolean },
    salesOrderId: string,
    tenantId: string,
    userId: string,
  ) {
    const { source, target, loaded } = moved;
    const folio = moved.folio ?? 'Una orden';
    // Textos cortos: el chofer los lee manejando su día, sin folios de viaje ni datos de Logística.
    const removed = target
      ? `${folio} pasó a otra unidad. Ya no la entregues.`
      : `${folio} ya no se entrega.${loaded ? ' Regrésala a la bodega.' : ''}`;
    await this.notices.notify(tenantId, {
      driverId: source.driver_id,
      kind: 'stop_removed',
      shippingId: source.id,
      salesOrderId,
      createdBy: userId,
      message: removed,
    });
    if (target) {
      await this.notices.notify(tenantId, {
        driverId: target.driver_id,
        kind: 'stop_added',
        shippingId: target.id,
        salesOrderId,
        createdBy: userId,
        message: `Te agregaron ${folio}.${loaded ? ' Recógela antes de entregarla.' : ''}`,
      });
    }
  }
}
