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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DriverPortalService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const typeorm_2 = require("typeorm");
const shipping_entity_1 = require("../../entities/logistics/shipping.entity");
const shipping_stop_entity_1 = require("../../entities/logistics/shipping-stop.entity");
const shipping_stop_line_entity_1 = require("../../entities/logistics/shipping-stop-line.entity");
const sales_order_detail_entity_1 = require("../../entities/sales-orders/sales-order-detail.entity");
const product_item_kind_enum_1 = require("../../entities/products/product-item-kind.enum");
const s3_service_1 = require("../../common/services/s3.service");
const shipping_delivery_service_1 = require("../shippings/services/shipping-delivery.service");
const driver_notices_service_1 = require("../shippings/services/driver-notices.service");
const shippings_service_1 = require("../shippings/shippings.service");
const sales_order_desk_status_1 = require("../sales-orders/sales-order-desk-status");
const sales_order_entity_1 = require("../../entities/sales-orders/sales-order.entity");
const report_delivery_dto_1 = require("./dto/report-delivery.dto");
const current_delivery_util_1 = require("../sales-orders/utils/current-delivery.util");
const return_reasons_util_1 = require("./return-reasons.util");
const MAX_EVIDENCE_BYTES = 8 * 1024 * 1024;
const QTY_EPSILON = 0.0005;
let DriverPortalService = class DriverPortalService {
    shippingRepo;
    stopRepo;
    dataSource;
    s3;
    delivery;
    shippings;
    notices;
    constructor(shippingRepo, stopRepo, dataSource, s3, delivery, shippings, notices) {
        this.shippingRepo = shippingRepo;
        this.stopRepo = stopRepo;
        this.dataSource = dataSource;
        this.s3 = s3;
        this.delivery = delivery;
        this.shippings = shippings;
        this.notices = notices;
    }
    async listMyShipments(tenantId, userId, date) {
        if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            throw new common_1.BadRequestException('Fecha no válida');
        }
        const rows = await this.shippingRepo.find({
            where: {
                tenant_id: tenantId,
                driver_id: userId,
                ...(date
                    ? { shipping_date: (0, typeorm_2.Raw)((column) => `${column} = :date`, { date }), status: (0, typeorm_2.Not)('Cancelado') }
                    : { status: (0, typeorm_2.In)([...shipping_entity_1.ACTIVE_SHIPPING_STATUSES]) }),
            },
            relations: ['truck', 'origin_billing_branch'],
            order: { shipping_date: 'ASC', created_at: 'ASC' },
            take: 20,
        });
        const progress = await this.delivery.progressByShipping(tenantId, rows.map((r) => r.id));
        return rows.map((row) => ({
            id: row.id,
            folio: row.folio ?? null,
            shipping_date: row.shipping_date,
            status: row.status,
            truck_name: row.truck?.name ?? null,
            truck_placa: row.truck?.placa ?? null,
            origin_billing_branch_name: row.origin_billing_branch?.code ?? null,
            progress: progress.get(row.id) ?? null,
        }));
    }
    async getMyShipment(id, tenantId, userId) {
        await this.assertOwnShipment(id, tenantId, userId);
        return this.delivery.getShipmentView(id, tenantId);
    }
    listNotices(tenantId, userId) {
        return this.notices.pending(tenantId, userId);
    }
    acknowledgeNotice(tenantId, userId, id) {
        return this.notices.acknowledge(tenantId, userId, id);
    }
    async startStop(shippingId, stopId, tenantId, userId) {
        const shipping = await this.assertOwnShipment(shippingId, tenantId, userId);
        this.assertActive(shipping);
        if (shipping.return_started_at) {
            throw new common_1.BadRequestException('La unidad ya está en retorno; avisa en la bodega');
        }
        const stop = await this.requireStop(shippingId, stopId, tenantId, userId);
        if (stop.approved_status) {
            throw new common_1.BadRequestException('Esta entrega ya fue aprobada por un operador');
        }
        const order = await this.dataSource.getRepository(sales_order_entity_1.SalesOrder).findOne({
            where: { id: stop.sales_order_id, tenant_id: tenantId },
        });
        if (!(0, sales_order_desk_status_1.isOnTruckStatus)(order?.general_status)) {
            throw new common_1.BadRequestException(`${order?.folio ?? 'La orden'} todavía no está cargada en la unidad. Avisa a Logística.`);
        }
        if (shipping.status === 'Creado') {
            await this.shippings.updateStatus(shippingId, { status: 'En Ruta' }, tenantId, userId);
        }
        if (!stop.delivery_started_at) {
            const result = await this.stopRepo.update({ id: stopId, shipping_id: shippingId, tenant_id: tenantId }, { delivery_started_at: new Date() });
            if (!result.affected)
                await this.throwRemoved(shippingId, tenantId, userId);
        }
        await this.delivery.emitChange(tenantId, shippingId, {
            stop_id: stopId,
            sales_order_id: stop.sales_order_id,
            started: true,
            source: 'driver',
        });
        return this.delivery.getShipmentView(shippingId, tenantId);
    }
    async cancelStart(shippingId, stopId, tenantId, userId) {
        this.assertActive(await this.assertOwnShipment(shippingId, tenantId, userId));
        const stop = await this.requireStop(shippingId, stopId, tenantId, userId);
        if (!stop.delivery_status && stop.delivery_started_at) {
            await this.stopRepo.update({ id: stopId, tenant_id: tenantId }, { delivery_started_at: null });
            await this.delivery.emitChange(tenantId, shippingId, { stop_id: stopId, source: 'driver' });
        }
        return this.delivery.getShipmentView(shippingId, tenantId);
    }
    assertActive(shipping) {
        if (!shipping_entity_1.ACTIVE_SHIPPING_STATUSES.includes(shipping.status)) {
            throw new common_1.BadRequestException(`El viaje ya está ${shipping.status}`);
        }
    }
    async requireStop(shippingId, stopId, tenantId, userId) {
        const stop = await this.stopRepo.findOne({
            where: { id: stopId, shipping_id: shippingId, tenant_id: tenantId },
        });
        if (!stop)
            return this.throwRemoved(shippingId, tenantId, userId);
        return stop;
    }
    async throwRemoved(shippingId, tenantId, userId) {
        const message = await this.notices.removedMessage(tenantId, userId, shippingId);
        throw new common_1.NotFoundException(message ?? 'Logística quitó esta orden de tu viaje. No la entregues.');
    }
    async reportStop(shippingId, stopId, tenantId, userId, rawPayload, files) {
        const shipping = await this.assertOwnShipment(shippingId, tenantId, userId);
        this.assertActive(shipping);
        const dto = await this.parsePayload(rawPayload);
        const stop = await this.requireStop(shippingId, stopId, tenantId, userId);
        if (stop.approved_status) {
            throw new common_1.BadRequestException('Esta entrega ya fue aprobada por un operador');
        }
        const notes = dto.notes?.trim() || null;
        this.assertImage(files.photo, 'La foto');
        this.assertImage(files.signature, 'La firma');
        if (!files.photo && !files.signature && !stop.delivery_photo && !stop.delivery_signature) {
            throw new common_1.BadRequestException('Agrega una foto o la firma del cliente como evidencia');
        }
        const redelivery = stop.redelivery_id
            ? (await (0, current_delivery_util_1.redeliveriesById)(this.dataSource.manager, [stop.redelivery_id])).get(stop.redelivery_id) ?? { lines: [] }
            : null;
        const details = (0, current_delivery_util_1.applyRedelivery)(await this.dataSource.getRepository(sales_order_detail_entity_1.SalesOrderDetail).find({
            where: { sales_order_id: stop.sales_order_id },
            relations: ['product'],
        }), redelivery).filter((d) => d.product?.item_kind !== product_item_kind_enum_1.ProductItemKind.Service);
        const deliveredByDetail = this.resolveDeliveredQuantities(dto, details);
        const returned = (0, return_reasons_util_1.resolveReturnReasons)(dto, details, deliveredByDetail);
        const reasons = [...new Set([...returned.values()].map((r) => r.reason))];
        const reason = reasons.length === 1 ? reasons[0] : null;
        const photoKey = files.photo
            ? await this.upload(tenantId, stop.id, 'delivery-photo', files.photo)
            : stop.delivery_photo;
        const signatureKey = files.signature
            ? await this.upload(tenantId, stop.id, 'delivery-signature', files.signature)
            : stop.delivery_signature;
        await this.dataSource.transaction(async (manager) => {
            const current = await manager.findOne(shipping_stop_entity_1.ShippingStop, {
                where: { id: stop.id, shipping_id: shippingId, tenant_id: tenantId },
                lock: { mode: 'pessimistic_write' },
            });
            if (!current)
                return this.throwRemoved(shippingId, tenantId, userId);
            if (current.approved_status) {
                throw new common_1.BadRequestException('Esta entrega ya fue aprobada por un operador');
            }
            await manager.update(shipping_stop_entity_1.ShippingStop, { id: stop.id }, {
                delivery_started_at: current.delivery_started_at ?? new Date(),
                delivery_receiver_name: dto.receiver_name?.trim() || null,
                delivery_status: dto.status,
                delivery_reason: reason,
                delivery_notes: notes,
                delivery_photo: photoKey,
                delivery_signature: signatureKey,
                delivery_reported_at: new Date(),
                delivery_reported_by: userId,
            });
            const lineRepo = manager.getRepository(shipping_stop_line_entity_1.ShippingStopLine);
            const existing = await lineRepo.find({
                where: { tenant_id: tenantId, shipping_stop_id: stop.id },
            });
            for (const detail of details) {
                const ordered = (0, shipping_delivery_service_1.toQty)(detail.quantity);
                const delivered = deliveredByDetail.get(detail.id) ?? 0;
                const row = existing.find((l) => l.sales_order_detail_id === detail.id) ??
                    lineRepo.create({
                        tenant_id: tenantId,
                        shipping_stop_id: stop.id,
                        sales_order_detail_id: detail.id,
                        product_id: detail.product_id,
                    });
                row.ordered_quantity = ordered;
                row.reported_delivered_quantity = delivered;
                row.reported_returned_quantity = (0, shipping_delivery_service_1.toQty)(ordered - delivered);
                row.reported_reason = returned.get(detail.id)?.reason ?? null;
                row.reported_notes = returned.get(detail.id)?.notes ?? null;
                await lineRepo.save(row);
            }
            if (shipping.status === 'Creado') {
                await manager.update(shipping_entity_1.Shipping, { id: shipping.id }, { status: 'En Ruta' });
            }
        });
        if (files.photo && stop.delivery_photo) {
            await this.s3.deleteFile(stop.delivery_photo).catch(() => undefined);
        }
        if (files.signature && stop.delivery_signature) {
            await this.s3.deleteFile(stop.delivery_signature).catch(() => undefined);
        }
        await this.delivery.emitChange(tenantId, shippingId, {
            stop_id: stop.id,
            sales_order_id: stop.sales_order_id,
            delivery_status: dto.status,
            source: 'driver',
        });
        return this.delivery.getShipmentView(shippingId, tenantId);
    }
    resolveDeliveredQuantities(dto, details) {
        const result = new Map();
        if (dto.status === 'delivered') {
            for (const d of details)
                result.set(d.id, (0, shipping_delivery_service_1.toQty)(d.quantity));
            return result;
        }
        if (dto.status === 'not_delivered') {
            for (const d of details)
                result.set(d.id, 0);
            return result;
        }
        const input = new Map((dto.lines ?? []).map((l) => [l.sales_order_detail_id, (0, shipping_delivery_service_1.toQty)(l.delivered_quantity)]));
        let anyDelivered = false;
        let anyReturned = false;
        for (const d of details) {
            const ordered = (0, shipping_delivery_service_1.toQty)(d.quantity);
            const delivered = input.has(d.id) ? input.get(d.id) : ordered;
            if (delivered - ordered > QTY_EPSILON) {
                throw new common_1.BadRequestException(`${d.product?.name ?? 'Un producto'}: no puedes entregar más de lo pedido (${ordered})`);
            }
            if (delivered > QTY_EPSILON)
                anyDelivered = true;
            if (ordered - delivered > QTY_EPSILON)
                anyReturned = true;
            result.set(d.id, delivered);
        }
        if (!anyReturned) {
            throw new common_1.BadRequestException('En una entrega parcial indica qué regresa en el camión');
        }
        if (!anyDelivered) {
            throw new common_1.BadRequestException('No se entregó nada: marca la orden como no entregada');
        }
        return result;
    }
    async parsePayload(raw) {
        let data = raw;
        if (typeof raw === 'string') {
            try {
                data = JSON.parse(raw);
            }
            catch {
                throw new common_1.BadRequestException('Datos del reporte inválidos');
            }
        }
        const dto = (0, class_transformer_1.plainToInstance)(report_delivery_dto_1.ReportDeliveryDto, data ?? {});
        const errors = await (0, class_validator_1.validate)(dto);
        if (errors.length) {
            throw new common_1.BadRequestException('Datos del reporte inválidos');
        }
        return dto;
    }
    assertImage(file, label) {
        if (!file)
            return;
        if (!/^image\//.test(file.mimetype || '')) {
            throw new common_1.BadRequestException(`${label} debe ser una imagen`);
        }
        if (file.size > MAX_EVIDENCE_BYTES) {
            throw new common_1.BadRequestException(`${label} pesa más de 8 MB`);
        }
    }
    upload(tenantId, stopId, kind, file) {
        return this.s3.uploadEntityFile(tenantId, 'shipping-stops', stopId, kind, file.buffer, file.originalname || `${kind}.png`, file.mimetype);
    }
    async assertOwnShipment(id, tenantId, userId) {
        const shipping = await this.shippingRepo.findOne({
            where: { id, tenant_id: tenantId },
        });
        if (!shipping)
            throw new common_1.NotFoundException('Envío no encontrado');
        if (shipping.driver_id !== userId) {
            throw new common_1.ForbiddenException('Este viaje ya está asignado a otro chofer');
        }
        return shipping;
    }
};
exports.DriverPortalService = DriverPortalService;
exports.DriverPortalService = DriverPortalService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(shipping_entity_1.Shipping)),
    __param(1, (0, typeorm_1.InjectRepository)(shipping_stop_entity_1.ShippingStop)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource,
        s3_service_1.S3Service,
        shipping_delivery_service_1.ShippingDeliveryService,
        shippings_service_1.ShippingsService,
        driver_notices_service_1.DriverNoticesService])
], DriverPortalService);
//# sourceMappingURL=driver-portal.service.js.map