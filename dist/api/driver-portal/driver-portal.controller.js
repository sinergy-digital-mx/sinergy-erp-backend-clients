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
exports.DriverPortalController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const driver_portal_service_1 = require("./driver-portal.service");
const driver_portal_constants_1 = require("./driver-portal.constants");
let DriverPortalController = class DriverPortalController {
    service;
    constructor(service) {
        this.service = service;
    }
    listMine(req, date) {
        return this.service.listMyShipments(req.user.tenant_id, req.user.id, date);
    }
    getMine(id, req) {
        return this.service.getMyShipment(id, req.user.tenant_id, req.user.id);
    }
    notices(req) {
        return this.service.listNotices(req.user.tenant_id, req.user.id);
    }
    acknowledge(noticeId, req) {
        return this.service.acknowledgeNotice(req.user.tenant_id, req.user.id, noticeId);
    }
    start(id, stopId, req) {
        return this.service.startStop(id, stopId, req.user.tenant_id, req.user.id);
    }
    cancelStart(id, stopId, req) {
        return this.service.cancelStart(id, stopId, req.user.tenant_id, req.user.id);
    }
    report(id, stopId, payload, files, req) {
        return this.service.reportStop(id, stopId, req.user.tenant_id, req.user.id, payload, {
            photo: files?.photo?.[0],
            signature: files?.signature?.[0],
        });
    }
};
exports.DriverPortalController = DriverPortalController;
__decorate([
    (0, common_1.Get)('shipments'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: driver_portal_constants_1.DRIVER_PORTAL_ENTITY_CODE, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Mis viajes activos, o los de un día (?date=YYYY-MM-DD, también cerrados)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('date')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], DriverPortalController.prototype, "listMine", null);
__decorate([
    (0, common_1.Get)('shipments/:id'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: driver_portal_constants_1.DRIVER_PORTAL_ENTITY_CODE, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Mi envío: paradas, órdenes, líneas y estado del reporte' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], DriverPortalController.prototype, "getMine", null);
__decorate([
    (0, common_1.Get)('notices'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: driver_portal_constants_1.DRIVER_PORTAL_ENTITY_CODE, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Avisos sin leer: órdenes o viajes que cambió Logística' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], DriverPortalController.prototype, "notices", null);
__decorate([
    (0, common_1.Post)('notices/:noticeId/ack'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: driver_portal_constants_1.DRIVER_PORTAL_ENTITY_CODE, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Marcar un aviso como enterado' }),
    __param(0, (0, common_1.Param)('noticeId')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], DriverPortalController.prototype, "acknowledge", null);
__decorate([
    (0, common_1.Post)('shipments/:id/stops/:stopId/start'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: driver_portal_constants_1.DRIVER_PORTAL_ENTITY_CODE, action: 'Update' }),
    (0, swagger_1.ApiOperation)({ summary: 'Iniciar la entrega de una orden (la primera pone el viaje En Ruta)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('stopId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], DriverPortalController.prototype, "start", null);
__decorate([
    (0, common_1.Post)('shipments/:id/stops/:stopId/cancel-start'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: driver_portal_constants_1.DRIVER_PORTAL_ENTITY_CODE, action: 'Update' }),
    (0, swagger_1.ApiOperation)({ summary: 'Dejar para después una entrega iniciada y no reportada' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('stopId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], DriverPortalController.prototype, "cancelStart", null);
__decorate([
    (0, common_1.Post)('shipments/:id/stops/:stopId/report'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: driver_portal_constants_1.DRIVER_PORTAL_ENTITY_CODE, action: 'Update' }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileFieldsInterceptor)([
        { name: 'photo', maxCount: 1 },
        { name: 'signature', maxCount: 1 },
    ])),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({
        summary: 'Pre-reporte de entrega (entregada / parcial / no entregada) con foto y/o firma. Campo `payload` = JSON.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('stopId')),
    __param(2, (0, common_1.Body)('payload')),
    __param(3, (0, common_1.UploadedFiles)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, Object, Object]),
    __metadata("design:returntype", void 0)
], DriverPortalController.prototype, "report", null);
exports.DriverPortalController = DriverPortalController = __decorate([
    (0, swagger_1.ApiTags)('Driver Portal'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/driver-portal'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [driver_portal_service_1.DriverPortalService])
], DriverPortalController);
//# sourceMappingURL=driver-portal.controller.js.map