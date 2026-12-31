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
exports.ReceivablesController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const receivables_dto_1 = require("./dto/receivables.dto");
const payment_application_service_1 = require("./services/payment-application.service");
const payment_complements_service_1 = require("./services/payment-complements.service");
const receivable_payment_service_1 = require("./services/receivable-payment.service");
const receivables_export_service_1 = require("./services/receivables-export.service");
const receivables_service_1 = require("./services/receivables.service");
const READ = { entityType: 'Accounting', action: 'ViewCollections' };
const READ_CFDI = { entityType: 'electronic_invoices', action: 'Read' };
const MANAGE = { entityType: 'Accounting', action: 'ManageReceivables' };
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
let ReceivablesController = class ReceivablesController {
    receivables;
    exports;
    payments;
    applications;
    complements;
    constructor(receivables, exports, payments, applications, complements) {
        this.receivables = receivables;
        this.exports = exports;
        this.payments = payments;
        this.applications = applications;
        this.complements = complements;
    }
    async aging(query, req) {
        const { documents: _documents, parties: _parties, ...report } = await this.receivables.aging(req.user.tenant_id, query);
        return report;
    }
    async agingExcel(query, req, res) {
        this.send(res, await this.exports.agingExcel(req.user.tenant_id, query), XLSX);
    }
    statement(query, req) {
        if (!query.customer_id)
            throw new common_1.BadRequestException('Elige un cliente.');
        return this.receivables.statement(req.user.tenant_id, query);
    }
    async statementExcel(query, req, res) {
        this.send(res, await this.exports.statementExcel(req.user.tenant_id, query), XLSX);
    }
    async statementPdf(query, req, res) {
        this.send(res, await this.exports.statementPdf(req.user.tenant_id, query), 'application/pdf');
    }
    applicationCompanies(query, req) {
        return this.applications.companies(req.user.tenant_id, query);
    }
    applicationDocuments(customerId, query, req) {
        return this.applications.documents(req.user.tenant_id, customerId, query);
    }
    listPayments(query, req) {
        return this.receivables.payments(req.user.tenant_id, query);
    }
    createPayment(dto, req) {
        return this.payments.create(req.user.tenant_id, req.user.id, dto);
    }
    listComplements(query, req) {
        return this.complements.list(req.user.tenant_id, query);
    }
    async downloadComplements(dto, req, res) {
        const file = await this.complements.download(req.user.tenant_id, dto);
        this.send(res, file, file.type);
    }
    assignAgent(dto, req) {
        return this.receivables.assignAgent(req.user.tenant_id, dto);
    }
    async agentsExcel(req, res) {
        this.send(res, { buffer: await this.exports.agentsExcel(req.user.tenant_id), filename: 'agentes-de-cobranza.xlsx' }, XLSX);
    }
    importAgents(file, req) {
        if (!file?.buffer)
            throw new common_1.BadRequestException('Sube el Excel de agentes.');
        return this.exports.importAgents(req.user.tenant_id, file.buffer);
    }
    bankAccounts(req) {
        return this.receivables.bankAccounts(req.user.tenant_id);
    }
    createBankAccount(dto, req) {
        return this.receivables.saveBankAccount(req.user.tenant_id, dto);
    }
    updateBankAccount(id, dto, req) {
        return this.receivables.saveBankAccount(req.user.tenant_id, dto, id);
    }
    send(res, file, type) {
        res.setHeader('Content-Type', type);
        res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
        res.send(file.buffer);
    }
};
exports.ReceivablesController = ReceivablesController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequirePermissions)(READ),
    (0, swagger_1.ApiOperation)({ summary: 'Antigüedad de saldos por razón social, con sus sucursales' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [receivables_dto_1.QueryReceivablesDto, Object]),
    __metadata("design:returntype", Promise)
], ReceivablesController.prototype, "aging", null);
__decorate([
    (0, common_1.Get)('export/excel'),
    (0, require_permissions_decorator_1.RequirePermissions)(READ),
    (0, swagger_1.ApiOperation)({ summary: 'Antigüedad de saldos y pronóstico de cobranza en Excel' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [receivables_dto_1.ExportReceivablesDto, Object, Object]),
    __metadata("design:returntype", Promise)
], ReceivablesController.prototype, "agingExcel", null);
__decorate([
    (0, common_1.Get)('statement'),
    (0, require_permissions_decorator_1.RequirePermissions)(READ),
    (0, swagger_1.ApiOperation)({ summary: 'Estado de cuenta de un cliente o de toda su razón social' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [receivables_dto_1.QueryStatementDto, Object]),
    __metadata("design:returntype", void 0)
], ReceivablesController.prototype, "statement", null);
__decorate([
    (0, common_1.Get)('statement/export/excel'),
    (0, require_permissions_decorator_1.RequirePermissions)(READ),
    (0, swagger_1.ApiOperation)({ summary: 'Estado de cuenta en Excel; sin cliente salen todos' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [receivables_dto_1.QueryStatementDto, Object, Object]),
    __metadata("design:returntype", Promise)
], ReceivablesController.prototype, "statementExcel", null);
__decorate([
    (0, common_1.Get)('statement/export/pdf'),
    (0, require_permissions_decorator_1.RequirePermissions)(READ),
    (0, swagger_1.ApiOperation)({ summary: 'Estado de cuenta en PDF' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [receivables_dto_1.QueryStatementDto, Object, Object]),
    __metadata("design:returntype", Promise)
], ReceivablesController.prototype, "statementPdf", null);
__decorate([
    (0, common_1.Get)('application'),
    (0, require_permissions_decorator_1.RequirePermissions)(READ),
    (0, swagger_1.ApiOperation)({ summary: 'Aplicar pagos: razones sociales con facturas o remisiones abiertas' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [receivables_dto_1.QueryPaymentApplicationDto, Object]),
    __metadata("design:returntype", void 0)
], ReceivablesController.prototype, "applicationCompanies", null);
__decorate([
    (0, common_1.Get)('application/:customerId'),
    (0, require_permissions_decorator_1.RequirePermissions)(READ),
    (0, swagger_1.ApiOperation)({ summary: 'Facturas y remisiones abiertas de toda la razón social' }),
    __param(0, (0, common_1.Param)('customerId', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, receivables_dto_1.QueryPaymentApplicationDto, Object]),
    __metadata("design:returntype", void 0)
], ReceivablesController.prototype, "applicationDocuments", null);
__decorate([
    (0, common_1.Get)('payments'),
    (0, require_permissions_decorator_1.RequirePermissions)(READ),
    (0, swagger_1.ApiOperation)({ summary: 'Pagos recibidos en un periodo' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [receivables_dto_1.QueryReceivablePaymentsDto, Object]),
    __metadata("design:returntype", void 0)
], ReceivablesController.prototype, "listPayments", null);
__decorate([
    (0, common_1.Post)('payments'),
    (0, require_permissions_decorator_1.RequirePermissions)(MANAGE),
    (0, swagger_1.ApiOperation)({ summary: 'Registrar un pago para una o varias ventas del cliente' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [receivables_dto_1.CreateReceivablePaymentDto, Object]),
    __metadata("design:returntype", void 0)
], ReceivablesController.prototype, "createPayment", null);
__decorate([
    (0, common_1.Get)('complements'),
    (0, require_permissions_decorator_1.RequirePermissions)(READ, READ_CFDI),
    (0, swagger_1.ApiOperation)({ summary: 'Complementos de pago (CEP) emitidos en un periodo, sin importar dónde se timbraron' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [receivables_dto_1.QueryComplementsDto, Object]),
    __metadata("design:returntype", void 0)
], ReceivablesController.prototype, "listComplements", null);
__decorate([
    (0, common_1.Post)('complements/download'),
    (0, common_1.HttpCode)(200),
    (0, require_permissions_decorator_1.RequirePermissions)(READ, READ_CFDI),
    (0, swagger_1.ApiOperation)({ summary: 'Descargar complementos: ZIP con PDF y XML, o la relación en Excel' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [receivables_dto_1.DownloadComplementsDto, Object, Object]),
    __metadata("design:returntype", Promise)
], ReceivablesController.prototype, "downloadComplements", null);
__decorate([
    (0, common_1.Post)('agents/assign'),
    (0, require_permissions_decorator_1.RequirePermissions)(MANAGE),
    (0, swagger_1.ApiOperation)({ summary: 'Poner o quitar el agente de cobranza de varios clientes' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [receivables_dto_1.AssignCollectionAgentDto, Object]),
    __metadata("design:returntype", void 0)
], ReceivablesController.prototype, "assignAgent", null);
__decorate([
    (0, common_1.Get)('agents/excel'),
    (0, require_permissions_decorator_1.RequirePermissions)(READ),
    (0, swagger_1.ApiOperation)({ summary: 'Lista de clientes para llenar su agente de cobranza' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ReceivablesController.prototype, "agentsExcel", null);
__decorate([
    (0, common_1.Post)('agents/import'),
    (0, require_permissions_decorator_1.RequirePermissions)(MANAGE),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', { limits: { fileSize: 5 * 1024 * 1024 } })),
    (0, swagger_1.ApiOperation)({ summary: 'Subir la lista de clientes con su agente de cobranza' }),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ReceivablesController.prototype, "importAgents", null);
__decorate([
    (0, common_1.Get)('bank-accounts'),
    (0, require_permissions_decorator_1.RequirePermissions)(READ),
    (0, swagger_1.ApiOperation)({ summary: 'Cuentas donde depositan los clientes' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ReceivablesController.prototype, "bankAccounts", null);
__decorate([
    (0, common_1.Post)('bank-accounts'),
    (0, require_permissions_decorator_1.RequirePermissions)(MANAGE),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [receivables_dto_1.SaveBankAccountDto, Object]),
    __metadata("design:returntype", void 0)
], ReceivablesController.prototype, "createBankAccount", null);
__decorate([
    (0, common_1.Patch)('bank-accounts/:id'),
    (0, require_permissions_decorator_1.RequirePermissions)(MANAGE),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, receivables_dto_1.SaveBankAccountDto, Object]),
    __metadata("design:returntype", void 0)
], ReceivablesController.prototype, "updateBankAccount", null);
exports.ReceivablesController = ReceivablesController = __decorate([
    (0, swagger_1.ApiTags)('Receivables'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/receivables'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [receivables_service_1.ReceivablesService,
        receivables_export_service_1.ReceivablesExportService,
        receivable_payment_service_1.ReceivablePaymentService,
        payment_application_service_1.PaymentApplicationService,
        payment_complements_service_1.PaymentComplementsService])
], ReceivablesController);
//# sourceMappingURL=receivables.controller.js.map