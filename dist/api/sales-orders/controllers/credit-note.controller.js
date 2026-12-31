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
exports.CreditNoteController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../auth/jwt-auth.guard");
const require_permissions_decorator_1 = require("../../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../../rbac/guards/permission.guard");
const permission_service_1 = require("../../rbac/services/permission.service");
const sales_order_permissions_1 = require("../constants/sales-order-permissions");
const credit_note_dto_1 = require("../dto/credit-note.dto");
const credit_note_service_1 = require("../services/credit-note.service");
const READ = [
    { entityType: 'electronic_invoices', action: 'Read' },
    { entityType: 'Accounting', action: 'ViewCollections' },
    ...sales_order_permissions_1.ORDER_ACCESS.stamp,
];
const APPROVE = { entityType: 'Accounting', action: 'ApproveCreditNotes' };
let CreditNoteController = class CreditNoteController {
    creditNotes;
    permissions;
    constructor(creditNotes, permissions) {
        this.creditNotes = creditNotes;
        this.permissions = permissions;
    }
    async list(query, req) {
        const { tenant_id: tenantId, id: userId } = req.user;
        const canApprove = await this.permissions.hasPermission(userId, tenantId, APPROVE.entityType, APPROVE.action);
        return this.creditNotes.list(tenantId, query, canApprove, userId);
    }
    pending(req) {
        return this.creditNotes.pendingCount(req.user.tenant_id);
    }
    invoices(query, req) {
        return this.creditNotes.searchInvoices(req.user.tenant_id, query);
    }
    invoice(id, req) {
        return this.creditNotes.invoiceDetail(req.user.tenant_id, id);
    }
    create(dto, req) {
        return this.creditNotes.create(req.user.tenant_id, req.user.id, dto);
    }
    stamp(id, req) {
        return this.creditNotes.stamp(req.user.tenant_id, req.user.id, id);
    }
    resolve(id, dto, req) {
        return this.creditNotes.resolve(req.user.tenant_id, req.user.id, id, dto.approve, dto.note);
    }
    discard(id, req) {
        return this.creditNotes.discard(req.user.tenant_id, id);
    }
};
exports.CreditNoteController = CreditNoteController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...READ),
    (0, swagger_1.ApiOperation)({ summary: 'Devoluciones sin nota, solicitudes abiertas y notas timbradas' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [credit_note_dto_1.QueryCreditNotesDto, Object]),
    __metadata("design:returntype", Promise)
], CreditNoteController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('pending'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...READ),
    (0, swagger_1.ApiOperation)({ summary: 'Cuántas esperan timbre y cuántas autorización' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CreditNoteController.prototype, "pending", null);
__decorate([
    (0, common_1.Get)('invoices'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.stamp),
    (0, swagger_1.ApiOperation)({ summary: 'Facturas vigentes para hacer una nota' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [credit_note_dto_1.QueryCreditNotesDto, Object]),
    __metadata("design:returntype", void 0)
], CreditNoteController.prototype, "invoices", null);
__decorate([
    (0, common_1.Get)('invoices/:id'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.stamp),
    (0, swagger_1.ApiOperation)({ summary: 'Productos de la factura y lo que se puede acreditar' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], CreditNoteController.prototype, "invoice", null);
__decorate([
    (0, common_1.Post)(),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.stamp),
    (0, swagger_1.ApiOperation)({ summary: 'Guardar la nota: queda lista para timbrar o espera autorización' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [credit_note_dto_1.CreateCreditNoteDto, Object]),
    __metadata("design:returntype", void 0)
], CreditNoteController.prototype, "create", null);
__decorate([
    (0, common_1.Post)(':id/stamp'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.stamp),
    (0, swagger_1.ApiOperation)({ summary: 'Timbrar la nota' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], CreditNoteController.prototype, "stamp", null);
__decorate([
    (0, common_1.Post)(':id/resolve'),
    (0, common_1.HttpCode)(204),
    (0, require_permissions_decorator_1.RequirePermissions)(APPROVE),
    (0, swagger_1.ApiOperation)({ summary: 'Autorizar o rechazar un reclamo' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, credit_note_dto_1.ResolveCreditNoteDto, Object]),
    __metadata("design:returntype", void 0)
], CreditNoteController.prototype, "resolve", null);
__decorate([
    (0, common_1.Post)(':id/discard'),
    (0, common_1.HttpCode)(204),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...sales_order_permissions_1.ORDER_ACCESS.stamp),
    (0, swagger_1.ApiOperation)({ summary: 'Quitar una nota sin timbrar' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], CreditNoteController.prototype, "discard", null);
exports.CreditNoteController = CreditNoteController = __decorate([
    (0, swagger_1.ApiTags)('Credit notes'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/credit-notes'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [credit_note_service_1.CreditNoteService,
        permission_service_1.PermissionService])
], CreditNoteController);
//# sourceMappingURL=credit-note.controller.js.map