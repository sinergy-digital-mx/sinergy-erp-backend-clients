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
var DriverNoticesService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DriverNoticesService = exports.DRIVER_NOTICE_EVENT = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const shipping_driver_notice_entity_1 = require("../../../entities/logistics/shipping-driver-notice.entity");
const realtime_gateway_1 = require("../../realtime/realtime.gateway");
exports.DRIVER_NOTICE_EVENT = 'driver:notice';
let DriverNoticesService = DriverNoticesService_1 = class DriverNoticesService {
    repo;
    realtime;
    logger = new common_1.Logger(DriverNoticesService_1.name);
    constructor(repo, realtime) {
        this.repo = repo;
        this.realtime = realtime;
    }
    async notify(tenantId, notice) {
        try {
            await this.repo.save(this.repo.create({
                tenant_id: tenantId,
                driver_id: notice.driverId,
                kind: notice.kind,
                message: notice.message.slice(0, 500),
                shipping_id: notice.shippingId ?? null,
                sales_order_id: notice.salesOrderId ?? null,
                created_by: notice.createdBy ?? null,
                acknowledged_at: null,
            }));
            this.realtime.emitToTenant(tenantId, exports.DRIVER_NOTICE_EVENT, { driver_id: notice.driverId });
        }
        catch (err) {
            this.logger.error(`No se pudo avisar al chofer: ${err.message}`);
        }
    }
    async pending(tenantId, driverId) {
        const rows = await this.repo.find({
            where: { tenant_id: tenantId, driver_id: driverId, acknowledged_at: (0, typeorm_2.IsNull)() },
            order: { created_at: 'DESC' },
            take: 20,
        });
        return rows.map(({ id, kind, message, shipping_id, sales_order_id, created_at }) => ({
            id,
            kind,
            message,
            shipping_id,
            sales_order_id,
            created_at,
        }));
    }
    async removedMessage(tenantId, driverId, shippingId) {
        const row = await this.repo.findOne({
            where: { tenant_id: tenantId, driver_id: driverId, shipping_id: shippingId, kind: 'stop_removed' },
            order: { created_at: 'DESC' },
        });
        return row?.message ?? null;
    }
    async acknowledge(tenantId, driverId, id) {
        const result = await this.repo.update({ id, tenant_id: tenantId, driver_id: driverId }, { acknowledged_at: new Date() });
        if (!result.affected)
            throw new common_1.NotFoundException('Aviso no encontrado');
        return { ok: true };
    }
};
exports.DriverNoticesService = DriverNoticesService;
exports.DriverNoticesService = DriverNoticesService = DriverNoticesService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(shipping_driver_notice_entity_1.ShippingDriverNotice)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        realtime_gateway_1.RealtimeGateway])
], DriverNoticesService);
//# sourceMappingURL=driver-notices.service.js.map