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
exports.RemissionController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../auth/jwt-auth.guard");
const require_permissions_decorator_1 = require("../../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../../rbac/guards/permission.guard");
const remission_dto_1 = require("../dto/remission.dto");
const remission_service_1 = require("../services/remission.service");
let RemissionController = class RemissionController {
    remissions;
    constructor(remissions) {
        this.remissions = remissions;
    }
    customers(req, search) {
        return this.remissions.customers(req.user.tenant_id, search);
    }
    orders(customerId, req) {
        return this.remissions.orders(req.user.tenant_id, customerId);
    }
    invoice(dto, req) {
        return this.remissions.invoice(req.user.tenant_id, req.user.id, dto);
    }
    pay(dto, req) {
        return this.remissions.pay(req.user.tenant_id, req.user.id, dto);
    }
};
exports.RemissionController = RemissionController;
__decorate([
    (0, common_1.Get)('customers'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Accounting', action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Clientes con remisiones por facturar o por pagar' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('search')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], RemissionController.prototype, "customers", null);
__decorate([
    (0, common_1.Get)('customers/:customerId'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Accounting', action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Remisiones abiertas de un cliente' }),
    __param(0, (0, common_1.Param)('customerId', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], RemissionController.prototype, "orders", null);
__decorate([
    (0, common_1.Post)('invoice'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Accounting', action: 'Read' }, { entityType: 'electronic_invoices', action: 'Stamp' }),
    (0, swagger_1.ApiOperation)({ summary: 'Facturar varias remisiones en un solo CFDI' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [remission_dto_1.InvoiceRemissionsDto, Object]),
    __metadata("design:returntype", void 0)
], RemissionController.prototype, "invoice", null);
__decorate([
    (0, common_1.Post)('payment'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Accounting', action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Registrar un pago para varias remisiones' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [remission_dto_1.PayRemissionsDto, Object]),
    __metadata("design:returntype", void 0)
], RemissionController.prototype, "pay", null);
exports.RemissionController = RemissionController = __decorate([
    (0, swagger_1.ApiTags)('Remissions'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/remissions'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [remission_service_1.RemissionService])
], RemissionController);
//# sourceMappingURL=remission.controller.js.map