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
exports.PaymentsController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const jwt_auth_guard_1 = require("../../auth/jwt-auth.guard");
const permission_guard_1 = require("../../rbac/guards/permission.guard");
const require_permissions_decorator_1 = require("../../rbac/decorators/require-permissions.decorator");
const tenant_context_service_1 = require("../../rbac/services/tenant-context.service");
const payments_service_1 = require("./payments.service");
const payment_receipt_service_1 = require("./payment-receipt.service");
const payment_receipt_whatsapp_service_1 = require("./payment-receipt-whatsapp.service");
const send_payment_receipt_whatsapp_dto_1 = require("./dto/send-payment-receipt-whatsapp.dto");
const whatsapp_constants_1 = require("../../whatsapp/whatsapp.constants");
const record_partial_payment_dto_1 = require("../dto/record-partial-payment.dto");
const generate_contract_payments_dto_1 = require("./dto/generate-contract-payments.dto");
const update_late_interest_dto_1 = require("./dto/update-late-interest.dto");
let PaymentsController = class PaymentsController {
    paymentsService;
    paymentReceiptService;
    paymentReceiptWhatsappService;
    tenantContext;
    constructor(paymentsService, paymentReceiptService, paymentReceiptWhatsappService, tenantContext) {
        this.paymentsService = paymentsService;
        this.paymentReceiptService = paymentReceiptService;
        this.paymentReceiptWhatsappService = paymentReceiptWhatsappService;
        this.tenantContext = tenantContext;
    }
    async generatePayments(contractId, dto = {}, req) {
        const tenantId = this.tenantContext.getCurrentTenantId();
        if (!tenantId) {
            throw new Error('Tenant context is required');
        }
        return this.paymentsService.generatePaymentsForContract(tenantId, contractId, dto ?? {});
    }
    async regeneratePayments(contractId, dto = {}, req) {
        const tenantId = this.tenantContext.getCurrentTenantId();
        if (!tenantId) {
            throw new Error('Tenant context is required');
        }
        return this.paymentsService.regeneratePaymentsForContract(tenantId, contractId, dto ?? {});
    }
    async getPayments(contractId, req) {
        const tenantId = this.tenantContext.getCurrentTenantId();
        if (!tenantId) {
            throw new Error('Tenant context is required');
        }
        return this.paymentsService.getContractPayments(tenantId, contractId);
    }
    async getStats(contractId, req) {
        const tenantId = this.tenantContext.getCurrentTenantId();
        if (!tenantId) {
            throw new Error('Tenant context is required');
        }
        return this.paymentsService.getContractPaymentStats(tenantId, contractId);
    }
    async previewSchedule(contractId, startDate) {
        const tenantId = this.tenantContext.getCurrentTenantId();
        if (!tenantId) {
            throw new Error('Tenant context is required');
        }
        return this.paymentsService.previewPaymentSchedule(tenantId, contractId, startDate);
    }
    getReceiptTemplate(contractId) {
        const organizationId = this.requireOrganizationId();
        return this.paymentReceiptService.getTemplate(organizationId, contractId);
    }
    updateReceiptTemplate(body) {
        const organizationId = this.requireOrganizationId();
        return this.paymentReceiptService.updateTemplate(organizationId, body);
    }
    uploadReceiptLogo(file, fiscalConfigurationId) {
        if (!file) {
            throw new common_1.BadRequestException('No se envió ningún archivo');
        }
        const organizationId = this.requireOrganizationId();
        return this.paymentReceiptService.uploadLogo(organizationId, fiscalConfigurationId || '', file);
    }
    async downloadReceipt(contractId, paymentId, res) {
        const organizationId = this.requireOrganizationId();
        const { buffer, filename } = await this.paymentReceiptService.pdf(organizationId, contractId, paymentId);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', (0, payment_receipt_service_1.attachmentDisposition)(filename));
        res.send(buffer);
    }
    composeReceipt(contractId, paymentId) {
        const organizationId = this.requireOrganizationId();
        return this.paymentReceiptService.compose(organizationId, contractId, paymentId);
    }
    sendReceipt(contractId, paymentId, body) {
        const organizationId = this.requireOrganizationId();
        return this.paymentReceiptService.send(organizationId, contractId, paymentId, body);
    }
    composeReceiptWhatsapp(contractId, paymentId) {
        const organizationId = this.requireOrganizationId();
        return this.paymentReceiptWhatsappService.compose(organizationId, contractId, paymentId);
    }
    sendReceiptWhatsapp(contractId, paymentId, dto) {
        const organizationId = this.requireOrganizationId();
        return this.paymentReceiptWhatsappService.send(organizationId, this.requireUserId(), contractId, paymentId, dto ?? {});
    }
    async getPayment(contractId, paymentId, req) {
        const tenantId = this.tenantContext.getCurrentTenantId();
        if (!tenantId) {
            throw new Error('Tenant context is required');
        }
        return this.paymentsService.getPayment(tenantId, paymentId);
    }
    async updatePayment(contractId, paymentId, body, req) {
        const tenantId = this.tenantContext.getCurrentTenantId();
        if (!tenantId) {
            throw new Error('Tenant context is required');
        }
        return this.paymentsService.updatePayment(tenantId, paymentId, body);
    }
    async recordPayment(contractId, paymentId, dto, req) {
        const tenantId = this.tenantContext.getCurrentTenantId();
        if (!tenantId) {
            throw new Error('Tenant context is required');
        }
        return this.paymentsService.recordPayment(tenantId, paymentId, dto.amount, dto.payment_date, dto.payment_method, dto.reference_number, dto.notes);
    }
    async cancelPayment(contractId, paymentId, req) {
        const tenantId = this.tenantContext.getCurrentTenantId();
        if (!tenantId) {
            throw new Error('Tenant context is required');
        }
        return this.paymentsService.cancelPayment(tenantId, paymentId);
    }
    async updateLateInterest(contractId, paymentId, dto) {
        const tenantId = this.tenantContext.getCurrentTenantId();
        if (!tenantId) {
            throw new Error('Tenant context is required');
        }
        return this.paymentsService.updateLateInterest(tenantId, paymentId, dto);
    }
    async resetPayment(contractId, paymentId, req) {
        const tenantId = this.tenantContext.getCurrentTenantId();
        if (!tenantId) {
            throw new Error('Tenant context is required');
        }
        return this.paymentsService.resetPayment(tenantId, paymentId);
    }
    async deletePayment(contractId, paymentId, req) {
        const tenantId = this.tenantContext.getCurrentTenantId();
        if (!tenantId) {
            throw new Error('Tenant context is required');
        }
        await this.paymentsService.deletePayment(tenantId, paymentId);
        return { message: 'Payment deleted successfully' };
    }
    async markOverduePayments(contractId, req) {
        const tenantId = this.tenantContext.getCurrentTenantId();
        if (!tenantId) {
            throw new Error('Tenant context is required');
        }
        const updatedCount = await this.paymentsService.markOverduePayments(tenantId);
        return {
            message: `Marked ${updatedCount} payments as overdue`,
            updated_count: updatedCount,
        };
    }
    requireUserId() {
        const userId = this.tenantContext.getCurrentUserId();
        if (!userId) {
            throw new Error('Se requiere el contexto de la organización');
        }
        return userId;
    }
    requireOrganizationId() {
        const organizationId = this.tenantContext.getCurrentTenantId();
        if (!organizationId) {
            throw new Error('Tenant context is required');
        }
        return organizationId;
    }
};
exports.PaymentsController = PaymentsController;
__decorate([
    (0, common_1.Post)('generate'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Create' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, generate_contract_payments_dto_1.GenerateContractPaymentsDto, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "generatePayments", null);
__decorate([
    (0, common_1.Post)('regenerate'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Create' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, generate_contract_payments_dto_1.GenerateContractPaymentsDto, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "regeneratePayments", null);
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Read' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "getPayments", null);
__decorate([
    (0, common_1.Get)('stats'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Read' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "getStats", null);
__decorate([
    (0, common_1.Get)('schedule-preview'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Read' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Query)('start_date')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "previewSchedule", null);
__decorate([
    (0, common_1.Get)('receipt-template'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Read' }),
    __param(0, (0, common_1.Param)('contractId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "getReceiptTemplate", null);
__decorate([
    (0, common_1.Patch)('receipt-template'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Update' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "updateReceiptTemplate", null);
__decorate([
    (0, common_1.Post)('receipt-template/logo'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Update' }),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file')),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Body)('fiscal_configuration_id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "uploadReceiptLogo", null);
__decorate([
    (0, common_1.Get)(':paymentId/receipt.pdf'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Read' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Param)('paymentId')),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "downloadReceipt", null);
__decorate([
    (0, common_1.Get)(':paymentId/receipt/compose'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Read' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Param)('paymentId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "composeReceipt", null);
__decorate([
    (0, common_1.Post)(':paymentId/receipt/send'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Update' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Param)('paymentId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "sendReceipt", null);
__decorate([
    (0, common_1.Get)(':paymentId/receipt/whatsapp/compose'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Read' }, { entityType: whatsapp_constants_1.WHATSAPP_ENTITY_CODE, action: 'Create' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Param)('paymentId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "composeReceiptWhatsapp", null);
__decorate([
    (0, common_1.Post)(':paymentId/receipt/whatsapp'),
    (0, common_1.HttpCode)(202),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Update' }, { entityType: whatsapp_constants_1.WHATSAPP_ENTITY_CODE, action: 'Create' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Param)('paymentId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, send_payment_receipt_whatsapp_dto_1.SendPaymentReceiptWhatsappDto]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "sendReceiptWhatsapp", null);
__decorate([
    (0, common_1.Get)(':paymentId'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Read' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Param)('paymentId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "getPayment", null);
__decorate([
    (0, common_1.Put)(':paymentId'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Update' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Param)('paymentId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "updatePayment", null);
__decorate([
    (0, common_1.Post)(':paymentId/pay'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Update' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Param)('paymentId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, record_partial_payment_dto_1.RecordPartialPaymentDto, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "recordPayment", null);
__decorate([
    (0, common_1.Post)(':paymentId/cancel'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Update' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Param)('paymentId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "cancelPayment", null);
__decorate([
    (0, common_1.Patch)(':paymentId/late-interest'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Update' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Param)('paymentId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, update_late_interest_dto_1.UpdateLateInterestDto]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "updateLateInterest", null);
__decorate([
    (0, common_1.Post)(':paymentId/reset'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Update' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Param)('paymentId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "resetPayment", null);
__decorate([
    (0, common_1.Delete)(':paymentId'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Delete' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Param)('paymentId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "deletePayment", null);
__decorate([
    (0, common_1.Post)('mark-overdue'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Contract', action: 'Update' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "markOverduePayments", null);
exports.PaymentsController = PaymentsController = __decorate([
    (0, common_1.Controller)('tenant/contracts/:contractId/payments'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [payments_service_1.PaymentsService,
        payment_receipt_service_1.PaymentReceiptService,
        payment_receipt_whatsapp_service_1.PaymentReceiptWhatsappService,
        tenant_context_service_1.TenantContextService])
], PaymentsController);
//# sourceMappingURL=payments.controller.js.map