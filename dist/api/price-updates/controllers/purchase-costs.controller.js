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
exports.PurchaseCostsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../auth/jwt-auth.guard");
const require_permissions_decorator_1 = require("../../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../../rbac/guards/permission.guard");
const purchase_cost_dto_1 = require("../dto/purchase-cost.dto");
const price_updates_constants_1 = require("../price-updates.constants");
const purchase_cost_service_1 = require("../services/purchase-cost.service");
let PurchaseCostsController = class PurchaseCostsController {
    costs;
    constructor(costs) {
        this.costs = costs;
    }
    list(query, req) {
        return this.costs.list(req.user.tenant_id, query);
    }
    history(productId, req) {
        return this.costs.history(req.user.tenant_id, productId);
    }
    save(productId, dto, req) {
        return this.costs.save(req.user.tenant_id, req.user.id ?? null, productId, dto);
    }
};
exports.PurchaseCostsController = PurchaseCostsController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Costs'),
    (0, swagger_1.ApiOperation)({ summary: 'Último costo de compra por producto' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [purchase_cost_dto_1.QueryPurchaseCostsDto, Object]),
    __metadata("design:returntype", void 0)
], PurchaseCostsController.prototype, "list", null);
__decorate([
    (0, common_1.Get)(':productId/history'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Costs'),
    (0, swagger_1.ApiOperation)({ summary: 'Últimos costos capturados de un producto' }),
    __param(0, (0, common_1.Param)('productId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], PurchaseCostsController.prototype, "history", null);
__decorate([
    (0, common_1.Put)(':productId'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Costs'),
    (0, swagger_1.ApiOperation)({
        summary: 'Guardar el costo de un producto',
        description: 'Actualiza la lista de costos y su historial. No cambia precios ni versiones: el borrador lo trae cuando se pide.',
    }),
    __param(0, (0, common_1.Param)('productId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, purchase_cost_dto_1.SavePurchaseCostDto, Object]),
    __metadata("design:returntype", void 0)
], PurchaseCostsController.prototype, "save", null);
exports.PurchaseCostsController = PurchaseCostsController = __decorate([
    (0, swagger_1.ApiTags)('Actualización de precio · costos de compra'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/price-updates/costs'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [purchase_cost_service_1.PurchaseCostService])
], PurchaseCostsController);
//# sourceMappingURL=purchase-costs.controller.js.map