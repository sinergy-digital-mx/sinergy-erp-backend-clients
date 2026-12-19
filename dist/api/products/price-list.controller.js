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
exports.PriceListController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const price_list_service_1 = require("./price-list.service");
const create_price_list_dto_1 = require("./dto/create-price-list.dto");
const update_price_list_dto_1 = require("./dto/update-price-list.dto");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
let PriceListController = class PriceListController {
    priceListService;
    constructor(priceListService) {
        this.priceListService = priceListService;
    }
    create(dto, req) {
        return this.priceListService.create(dto, req.user.tenant_id);
    }
    findAll(req, fiscalId, branchId) {
        return this.priceListService.findAll(req.user.tenant_id, fiscalId?.trim() || null, branchId?.trim() || null);
    }
    duplicate(id, dto, req) {
        return this.priceListService.duplicate(id, req.user.tenant_id, dto);
    }
    findOne(id, req) {
        return this.priceListService.findOne(id, req.user.tenant_id);
    }
    update(id, dto, req) {
        return this.priceListService.update(id, dto, req.user.tenant_id);
    }
    remove(id, req) {
        return this.priceListService.remove(id, req.user.tenant_id);
    }
};
exports.PriceListController = PriceListController;
__decorate([
    (0, common_1.Post)(),
    (0, require_permissions_decorator_1.RequirePermission)('Product', 'Create'),
    (0, swagger_1.ApiOperation)({ summary: 'Crear lista de precios' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Lista creada exitosamente' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_price_list_dto_1.CreatePriceListDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequirePermission)('Product', 'Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Listar listas de precios' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Listas obtenidas' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)('fiscal_configuration_id')),
    __param(2, (0, common_1.Query)('billing_branch_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], PriceListController.prototype, "findAll", null);
__decorate([
    (0, common_1.Post)(':id/duplicate'),
    (0, require_permissions_decorator_1.RequirePermission)('Product', 'Create'),
    (0, swagger_1.ApiOperation)({ summary: 'Duplicar lista con todos sus precios (p. ej. para otra razón social)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_price_list_dto_1.DuplicatePriceListDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListController.prototype, "duplicate", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, require_permissions_decorator_1.RequirePermission)('Product', 'Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Obtener lista de precios' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Lista encontrada' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], PriceListController.prototype, "findOne", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, require_permissions_decorator_1.RequirePermission)('Product', 'Update'),
    (0, swagger_1.ApiOperation)({ summary: 'Actualizar lista de precios' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Lista actualizada' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_price_list_dto_1.UpdatePriceListDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, require_permissions_decorator_1.RequirePermission)('Product', 'Delete'),
    (0, swagger_1.ApiOperation)({ summary: 'Eliminar lista de precios' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Lista eliminada' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], PriceListController.prototype, "remove", null);
exports.PriceListController = PriceListController = __decorate([
    (0, swagger_1.ApiTags)('Price Lists'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/price-lists'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [price_list_service_1.PriceListService])
], PriceListController);
//# sourceMappingURL=price-list.controller.js.map