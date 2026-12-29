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
exports.InventoryAdjustmentController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const inventory_adjustment_dto_1 = require("./dto/inventory-adjustment.dto");
const inventory_adjustment_service_1 = require("./services/inventory-adjustment.service");
const ENTITY = 'InventoryAdjustment';
let InventoryAdjustmentController = class InventoryAdjustmentController {
    adjustments;
    constructor(adjustments) {
        this.adjustments = adjustments;
    }
    findAll(filters, req) {
        return this.adjustments.findAll(req.user.tenant_id, filters);
    }
    summary(filters, req) {
        return this.adjustments.monthlySummary(req.user.tenant_id, filters);
    }
    lookupProducts(filters, req) {
        return this.adjustments.lookupProducts(req.user.tenant_id, filters);
    }
    lookupSourceBatches(filters, req) {
        return this.adjustments.lookupSourceBatches(req.user.tenant_id, filters);
    }
    findOne(id, req) {
        return this.adjustments.findById(id, req.user.tenant_id);
    }
    create(dto, req) {
        return this.adjustments.create(dto, req.user.tenant_id, req.user.id);
    }
    update(id, dto, req) {
        return this.adjustments.update(id, dto, req.user.tenant_id);
    }
    addLine(id, dto, req) {
        return this.adjustments.addLine(id, dto, req.user.tenant_id);
    }
    updateLine(id, lineId, dto, req) {
        return this.adjustments.updateLine(id, lineId, dto, req.user.tenant_id);
    }
    removeLine(id, lineId, req) {
        return this.adjustments.removeLine(id, lineId, req.user.tenant_id);
    }
    uploadEvidence(id, lineId, file, req) {
        return this.adjustments.uploadEvidence(id, lineId, file, req.user.tenant_id);
    }
    removeEvidence(id, lineId, req) {
        return this.adjustments.removeEvidence(id, lineId, req.user.tenant_id);
    }
    evidenceUrl(id, lineId, req) {
        return this.adjustments.evidenceUrl(id, lineId, req.user.tenant_id);
    }
    submit(id, req) {
        return this.adjustments.submit(id, req.user.tenant_id, req.user.id);
    }
    authorize(id, dto, req) {
        return this.adjustments.authorize(id, dto, req.user.tenant_id, req.user.id);
    }
    reject(id, dto, req) {
        return this.adjustments.reject(id, dto, req.user.tenant_id, req.user.id);
    }
    cancel(id, dto, req) {
        return this.adjustments.cancel(id, dto, req.user.tenant_id, req.user.id);
    }
};
exports.InventoryAdjustmentController = InventoryAdjustmentController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Listar ajustes de inventario' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [inventory_adjustment_dto_1.QueryInventoryAdjustmentDto, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('summary'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Resumen mensual de ajustes autorizados (valor que entra por tipo)' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [inventory_adjustment_dto_1.InventoryAdjustmentSummaryQueryDto, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "summary", null);
__decorate([
    (0, common_1.Get)('lookup/products'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Buscar productos (aunque no tengan lotes) con sus unidades' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [inventory_adjustment_dto_1.InventoryAdjustmentProductLookupDto, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "lookupProducts", null);
__decorate([
    (0, common_1.Get)('lookup/source-batches'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Lotes con existencia del almacén para reclasificar' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [inventory_adjustment_dto_1.InventoryAdjustmentBatchLookupDto, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "lookupSourceBatches", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Detalle del ajuste con renglones' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "findOne", null);
__decorate([
    (0, common_1.Post)(),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Crear ajuste en borrador' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [inventory_adjustment_dto_1.CreateInventoryAdjustmentDto, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Editar notas (solo borrador)' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, inventory_adjustment_dto_1.UpdateInventoryAdjustmentDto, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "update", null);
__decorate([
    (0, common_1.Post)(':id/lines'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Agregar renglón (reclasificación o entrada manual)' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, inventory_adjustment_dto_1.InventoryAdjustmentLineDto, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "addLine", null);
__decorate([
    (0, common_1.Patch)(':id/lines/:lineId'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Editar renglón (solo borrador)' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('lineId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, inventory_adjustment_dto_1.InventoryAdjustmentLineDto, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "updateLine", null);
__decorate([
    (0, common_1.Delete)(':id/lines/:lineId'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Quitar renglón (solo borrador)' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('lineId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "removeLine", null);
__decorate([
    (0, common_1.Post)(':id/lines/:lineId/evidence'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Create' }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', { limits: { fileSize: inventory_adjustment_dto_1.ADJUSTMENT_EVIDENCE_MAX_BYTES } })),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({ summary: 'Subir foto de evidencia (opcional, JPG/PNG/WEBP, 10 MB)' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('lineId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.UploadedFile)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "uploadEvidence", null);
__decorate([
    (0, common_1.Delete)(':id/lines/:lineId/evidence'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Quitar foto de evidencia' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('lineId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "removeEvidence", null);
__decorate([
    (0, common_1.Get)(':id/lines/:lineId/evidence'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Liga temporal (15 min) a la foto de evidencia' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('lineId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "evidenceUrl", null);
__decorate([
    (0, common_1.Post)(':id/submit'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Enviar a autorización' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "submit", null);
__decorate([
    (0, common_1.Post)(':id/authorize'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Authorize' }),
    (0, swagger_1.ApiOperation)({ summary: 'Autorizar y aplicar (crea lotes y movimientos de kardex)' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, inventory_adjustment_dto_1.InventoryAdjustmentActionDto, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "authorize", null);
__decorate([
    (0, common_1.Post)(':id/reject'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Authorize' }),
    (0, swagger_1.ApiOperation)({ summary: 'Rechazar: regresa a borrador con el motivo' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, inventory_adjustment_dto_1.RejectInventoryAdjustmentDto, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "reject", null);
__decorate([
    (0, common_1.Post)(':id/cancel'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: ENTITY, action: 'Create' }),
    (0, swagger_1.ApiOperation)({ summary: 'Cancelar (no mueve existencia)' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, inventory_adjustment_dto_1.InventoryAdjustmentActionDto, Object]),
    __metadata("design:returntype", void 0)
], InventoryAdjustmentController.prototype, "cancel", null);
exports.InventoryAdjustmentController = InventoryAdjustmentController = __decorate([
    (0, common_1.Controller)('tenant/inventory/adjustments'),
    (0, swagger_1.ApiTags)('Inventory Adjustments'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [inventory_adjustment_service_1.InventoryAdjustmentService])
], InventoryAdjustmentController);
//# sourceMappingURL=inventory-adjustment.controller.js.map