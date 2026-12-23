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
exports.UnitReturnsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const unit_returns_service_1 = require("./unit-returns.service");
const unit_return_dto_1 = require("./dto/unit-return.dto");
const ENTITY = 'UnitReturn';
let UnitReturnsController = class UnitReturnsController {
    service;
    constructor(service) {
        this.service = service;
    }
    list(query, req) {
        return this.service.list(req.user.tenant_id, query);
    }
    stats(query, req) {
        return this.service.stats(req.user.tenant_id, query);
    }
    findOne(id, req) {
        return this.service.findOne(id, req.user.tenant_id);
    }
    start(id, req) {
        return this.service.start(id, req.user.tenant_id, req.user.id);
    }
    approve(id, stopId, dto, req) {
        return this.service.approveStop(id, stopId, req.user.tenant_id, req.user.id, dto);
    }
    reopen(id, stopId, req) {
        return this.service.reopenStop(id, stopId, req.user.tenant_id);
    }
    close(id, dto, req) {
        return this.service.close(id, req.user.tenant_id, req.user.id, dto);
    }
};
exports.UnitReturnsController = UnitReturnsController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Envíos por revisar (en ruta) o ya cerrados' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [unit_return_dto_1.QueryUnitReturnsDto, Object]),
    __metadata("design:returntype", void 0)
], UnitReturnsController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('stats'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Resumen: en ruta, entregas por aprobar, listos para cerrar' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [unit_return_dto_1.QueryUnitReturnStatsDto, Object]),
    __metadata("design:returntype", void 0)
], UnitReturnsController.prototype, "stats", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Envío con reportes del chofer, evidencia y líneas' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], UnitReturnsController.prototype, "findOne", null);
__decorate([
    (0, common_1.Post)(':id/start'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Update' }),
    (0, swagger_1.ApiOperation)({ summary: 'Iniciar el retorno: la unidad llegó y se empieza a recibir' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], UnitReturnsController.prototype, "start", null);
__decorate([
    (0, common_1.Post)(':id/stops/:stopId/approve'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Update' }),
    (0, swagger_1.ApiOperation)({ summary: 'Aprobar el resultado de una orden (completa / parcial / no entregada)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('stopId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, unit_return_dto_1.ApproveStopDto, Object]),
    __metadata("design:returntype", void 0)
], UnitReturnsController.prototype, "approve", null);
__decorate([
    (0, common_1.Post)(':id/stops/:stopId/reopen'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Update' }),
    (0, swagger_1.ApiOperation)({ summary: 'Quitar la aprobación de una orden (envío abierto)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('stopId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], UnitReturnsController.prototype, "reopen", null);
__decorate([
    (0, common_1.Post)(':id/close'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Update' }),
    (0, swagger_1.ApiOperation)({
        summary: 'Cerrar el envío: devoluciones a inventario / merma, estatus final de OV y unidad libre',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, unit_return_dto_1.CloseUnitReturnDto, Object]),
    __metadata("design:returntype", void 0)
], UnitReturnsController.prototype, "close", null);
exports.UnitReturnsController = UnitReturnsController = __decorate([
    (0, swagger_1.ApiTags)('Unit Returns'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/unit-returns'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [unit_returns_service_1.UnitReturnsService])
], UnitReturnsController);
//# sourceMappingURL=unit-returns.controller.js.map