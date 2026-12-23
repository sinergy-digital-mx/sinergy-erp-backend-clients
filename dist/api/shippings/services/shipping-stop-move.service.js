"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShippingStopMoveService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const shipping_entity_1 = require("../../../entities/logistics/shipping.entity");
const shipping_stop_entity_1 = require("../../../entities/logistics/shipping-stop.entity");
const sales_order_entity_1 = require("../../../entities/sales-orders/sales-order.entity");
const sales_order_desk_status_1 = require("../../sales-orders/sales-order-desk-status");
const shippings_service_1 = require("../shippings.service");
const driver_notices_service_1 = require("./driver-notices.service");
const shipping_delivery_service_1 = require("./shipping-delivery.service");
let ShippingStopMoveService = class ShippingStopMoveService {
    dataSource;
    shippings;
    notices;
    delivery;
    constructor(dataSource, shippings, notices, delivery) {
        this.dataSource = dataSource;
        this.shippings = shippings;
        this.notices = notices;
        this.delivery = delivery;
    }
    async move(shippingId, salesOrderId, dto, tenantId, userId) {
        const targetId = dto.target_shipping_id || null;
        if (targetId === shippingId) {
            throw new common_1.BadRequestException('La orden ya va en ese viaje');
        }
        const moved = await this.dataSource.transaction(async (manager) => {
            const trips = new Map();
            for (const id of [shippingId, targetId].filter((v) => !!v).sort()) {
                const trip = await manager.findOne(shipping_entity_1.Shipping, {
                    where: { id, tenant_id: tenantId },
                    lock: { mode: 'pessimistic_write' },
                });
                if (!trip)
                    throw new common_1.NotFoundException('Viaje no encontrado');
                trips.set(id, trip);
            }
            const source = trips.get(shippingId);
            const target = targetId ? trips.get(targetId) : null;
            this.assertOpen(source);
            if (target) {
                this.assertOpen(target);
                if (target.origin_billing_branch_id !== source.origin_billing_branch_id) {
                    throw new common_1.BadRequestException('Los dos viajes deben salir de la misma sucursal');
                }
            }
            const stop = await manager.findOne(shipping_stop_entity_1.ShippingStop, {
                where: { shipping_id: source.id, sales_order_id: salesOrderId, tenant_id: tenantId },
                lock: { mode: 'pessimistic_write' },
            });
            if (!stop)
                throw new common_1.NotFoundException('La orden ya no va en este viaje');
            if (stop.delivery_status || stop.approved_status) {
                throw new common_1.BadRequestException('El chofer ya reportó esta orden; no se puede cambiar de viaje');
            }
            if (stop.delivery_started_at) {
                throw new common_1.BadRequestException('El chofer está entregando esta orden en este momento');
            }
            const order = await manager.findOne(sales_order_entity_1.SalesOrder, {
                where: { id: salesOrderId, tenant_id: tenantId },
            });
            if (!order)
                throw new common_1.NotFoundException('Orden no encontrada');
            const loaded = (0, sales_order_desk_status_1.isOnTruckStatus)(order.general_status);
            if (target?.status === 'En Ruta' && !loaded) {
                throw new common_1.BadRequestException('La orden todavía no está cargada; no se puede pasar a un viaje que ya va en ruta');
            }
            if (target) {
                const last = await manager.findOne(shipping_stop_entity_1.ShippingStop, {
                    where: { shipping_id: target.id, tenant_id: tenantId },
                    order: { stop_sequence: 'DESC' },
                });
                await manager.update(shipping_stop_entity_1.ShippingStop, { id: stop.id }, { shipping_id: target.id, stop_sequence: (last?.stop_sequence ?? 0) + 1 });
            }
            else {
                await manager.delete(shipping_stop_entity_1.ShippingStop, { id: stop.id });
                if (loaded) {
                    await manager.update(sales_order_entity_1.SalesOrder, { id: order.id, tenant_id: tenantId }, {
                        general_status: order.corroborated_at || order.requires_selection_assembly
                            ? sales_order_desk_status_1.SALES_ORDER_STATUS_READY_TO_SHIP
                            : 'Surtida',
                        updated_by: userId,
                    });
                }
            }
            await this.resequence(manager, tenantId, source.id);
            await this.syncPlanner(manager, tenantId, salesOrderId, target);
            for (const trip of [source, target]) {
                if (trip?.carta_porte_environment === 'demo') {
                    await manager.update(shipping_entity_1.Shipping, { id: trip.id }, {
                        carta_porte_uuid: null,
                        carta_porte_idccp: null,
                        carta_porte_xml: null,
                        carta_porte_stamped_at: null,
                        carta_porte_error: null,
                        carta_porte_peso_kg: null,
                        carta_porte_environment: null,
                    });
                }
            }
            return { source, target, folio: order.folio, loaded };
        });
        await this.shippings.recalculateDistance(shippingId, tenantId);
        if (targetId)
            await this.shippings.recalculateDistance(targetId, tenantId);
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
    assertOpen(trip) {
        const name = trip.folio ?? 'El viaje';
        if (!shipping_entity_1.ACTIVE_SHIPPING_STATUSES.includes(trip.status)) {
            throw new common_1.BadRequestException(`${name} está ${trip.status}; ya no se puede cambiar`);
        }
        if (trip.return_started_at) {
            throw new common_1.BadRequestException(`${name} ya está en retorno de unidad`);
        }
        if (trip.carta_porte_uuid && trip.carta_porte_environment !== 'demo') {
            throw new common_1.BadRequestException(`${name} ya tiene carta porte timbrada; sus órdenes no se pueden cambiar`);
        }
    }
    async resequence(manager, tenantId, shippingId) {
        const stops = await manager.find(shipping_stop_entity_1.ShippingStop, {
            where: { shipping_id: shippingId, tenant_id: tenantId },
            order: { stop_sequence: 'ASC' },
        });
        for (const [index, stop] of stops.entries()) {
            if (stop.stop_sequence !== index + 1) {
                await manager.update(shipping_stop_entity_1.ShippingStop, { id: stop.id }, { stop_sequence: index + 1 });
            }
        }
    }
    async syncPlanner(manager, tenantId, salesOrderId, target) {
        if (!target) {
            await manager.query(`UPDATE planner_placements SET planner_shipment_id = NULL WHERE tenant_id = ? AND sales_order_id = ?`, [tenantId, salesOrderId]);
            return;
        }
        const [planned] = await manager.query(`SELECT id, DATE_FORMAT(planned_date, '%Y-%m-%d') AS planned_date
         FROM planner_shipments WHERE tenant_id = ? AND shipping_id = ? LIMIT 1`, [tenantId, target.id]);
        if (!planned) {
            await manager.query(`UPDATE planner_placements SET planner_shipment_id = NULL WHERE tenant_id = ? AND sales_order_id = ?`, [tenantId, salesOrderId]);
            return;
        }
        const [{ next }] = await manager.query(`SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM planner_placements WHERE tenant_id = ? AND planner_shipment_id = ?`, [tenantId, planned.id]);
        await manager.query(`INSERT INTO planner_placements (id, tenant_id, sales_order_id, planned_date, sort_order, planner_shipment_id)
       VALUES (UUID(), ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE planned_date = VALUES(planned_date), sort_order = VALUES(sort_order),
         planner_shipment_id = VALUES(planner_shipment_id)`, [tenantId, salesOrderId, planned.planned_date, Number(next) || 0, planned.id]);
    }
    async notifyDrivers(moved, salesOrderId, tenantId, userId) {
        const { source, target, loaded } = moved;
        const folio = moved.folio ?? 'Una orden';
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
};
exports.ShippingStopMoveService = ShippingStopMoveService;
exports.ShippingStopMoveService = ShippingStopMoveService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        shippings_service_1.ShippingsService,
        driver_notices_service_1.DriverNoticesService,
        shipping_delivery_service_1.ShippingDeliveryService])
], ShippingStopMoveService);
//# sourceMappingURL=shipping-stop-move.service.js.map