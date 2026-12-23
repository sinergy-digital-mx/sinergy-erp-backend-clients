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
exports.GeneralLedgerController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const general_ledger_dto_1 = require("./dto/general-ledger.dto");
const general_ledger_constants_1 = require("./general-ledger.constants");
const ledger_entries_service_1 = require("./services/ledger-entries.service");
const ledger_reports_service_1 = require("./services/ledger-reports.service");
const ledger_setup_service_1 = require("./services/ledger-setup.service");
const Can = (action) => (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'general_ledger', action });
let GeneralLedgerController = class GeneralLedgerController {
    setup;
    entries;
    reports;
    constructor(setup, entries, reports) {
        this.setup = setup;
        this.entries = entries;
        this.reports = reports;
    }
    fiscals(req) {
        return this.setup.listFiscals(req.user.tenant_id);
    }
    async settings(req, query) {
        return {
            settings: await this.setup.getSettings(req.user.tenant_id, query.fiscal_configuration_id),
            default_rules: general_ledger_constants_1.DEFAULT_RULES,
            groupings: general_ledger_constants_1.RULE_GROUPINGS,
        };
    }
    start(req, dto) {
        return this.setup.start(req.user.tenant_id, req.user.user_id, dto);
    }
    updateSettings(req, dto) {
        return this.setup.updateSettings(req.user.tenant_id, req.user.user_id, dto);
    }
    accounts(req, query) {
        return this.setup.listAccounts(req.user.tenant_id, query.fiscal_configuration_id);
    }
    createAccount(req, dto) {
        return this.setup.saveAccount(req.user.tenant_id, dto);
    }
    updateAccount(req, id, dto) {
        return this.setup.saveAccount(req.user.tenant_id, dto, id);
    }
    movements(req, id, query) {
        return this.reports.accountMovements(req.user.tenant_id, id, query);
    }
    pending(req, query) {
        return this.entries.pending(req.user.tenant_id, query.fiscal_configuration_id, query.period);
    }
    list(req, query) {
        return this.entries.list(req.user.tenant_id, query);
    }
    async exportEntries(req, query, res) {
        sendExcel(res, await this.entries.exportExcel(req.user.tenant_id, query.fiscal_configuration_id, query.period));
    }
    generate(req, dto) {
        return this.entries.generate(req.user.tenant_id, req.user.user_id, dto);
    }
    post(req, dto) {
        return this.entries.post(req.user.tenant_id, req.user.user_id, dto);
    }
    postPeriod(req, dto) {
        return this.entries.postPeriod(req.user.tenant_id, req.user.user_id, dto.fiscal_configuration_id, dto.period);
    }
    create(req, dto) {
        return this.entries.save(req.user.tenant_id, req.user.user_id, dto);
    }
    detail(req, id) {
        return this.entries.detail(req.user.tenant_id, id);
    }
    async exportEntry(req, id, query, res) {
        sendExcel(res, await this.entries.exportExcel(req.user.tenant_id, query.fiscal_configuration_id, query.period, id));
    }
    update(req, id, dto) {
        return this.entries.save(req.user.tenant_id, req.user.user_id, dto, id);
    }
    cancel(req, id, dto) {
        return this.entries.cancel(req.user.tenant_id, id, dto.reason);
    }
    remove(req, id) {
        return this.entries.removeDraft(req.user.tenant_id, id);
    }
    close(req, dto) {
        return this.entries.closePeriod(req.user.tenant_id, req.user.user_id, dto.fiscal_configuration_id, dto.period);
    }
    reopen(req, dto) {
        return this.entries.reopenPeriod(req.user.tenant_id, dto.fiscal_configuration_id, dto.period);
    }
    trialBalance(req, query) {
        return this.reports.trialBalance(req.user.tenant_id, query);
    }
    async exportTrialBalance(req, query, res) {
        sendExcel(res, await this.reports.exportTrialBalance(req.user.tenant_id, query));
    }
    balanceSheet(req, query) {
        return this.reports.balanceSheet(req.user.tenant_id, query);
    }
    async exportBalanceSheet(req, query, res) {
        sendExcel(res, await this.reports.exportBalanceSheet(req.user.tenant_id, query));
    }
    vat(req, query) {
        return this.reports.vat(req.user.tenant_id, query);
    }
    incomeStatement(req, query) {
        return this.reports.incomeStatement(req.user.tenant_id, query);
    }
    async exportStatement(req, query, res) {
        sendExcel(res, await this.reports.exportStatement(req.user.tenant_id, query));
    }
};
exports.GeneralLedgerController = GeneralLedgerController;
__decorate([
    (0, common_1.Get)('fiscals'),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Razones sociales que pueden llevar contabilidad' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "fiscals", null);
__decorate([
    (0, common_1.Get)('settings'),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Configuración contable de la razón social; settings = null si no se ha iniciado' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.FiscalQueryDto]),
    __metadata("design:returntype", Promise)
], GeneralLedgerController.prototype, "settings", null);
__decorate([
    (0, common_1.Post)('settings'),
    Can('Configure'),
    (0, swagger_1.ApiOperation)({ summary: 'Iniciar la contabilidad: catálogo inicial y reglas' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.SettingsDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "start", null);
__decorate([
    (0, common_1.Put)('settings'),
    Can('Configure'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.SettingsDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "updateSettings", null);
__decorate([
    (0, common_1.Get)('accounts'),
    Can('Read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.FiscalQueryDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "accounts", null);
__decorate([
    (0, common_1.Post)('accounts'),
    Can('Configure'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.SaveAccountDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "createAccount", null);
__decorate([
    (0, common_1.Put)('accounts/:id'),
    Can('Configure'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, general_ledger_dto_1.SaveAccountDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "updateAccount", null);
__decorate([
    (0, common_1.Get)('accounts/:id/movements'),
    Can('Read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, general_ledger_dto_1.AccountMovementsDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "movements", null);
__decorate([
    (0, common_1.Get)('pending'),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Documentos del mes sin póliza y los que necesitan atención' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.PeriodDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "pending", null);
__decorate([
    (0, common_1.Get)('entries'),
    Can('Read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.QueryEntriesDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('entries/export/excel'),
    Can('Read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.PeriodDto, Object]),
    __metadata("design:returntype", Promise)
], GeneralLedgerController.prototype, "exportEntries", null);
__decorate([
    (0, common_1.Post)('entries/generate'),
    (0, common_1.HttpCode)(200),
    Can('Create'),
    (0, swagger_1.ApiOperation)({ summary: 'Armar los borradores del mes desde la operación' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.GenerateEntriesDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "generate", null);
__decorate([
    (0, common_1.Post)('entries/post'),
    (0, common_1.HttpCode)(200),
    Can('Post'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.PostEntriesDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "post", null);
__decorate([
    (0, common_1.Post)('entries/post-period'),
    (0, common_1.HttpCode)(200),
    Can('Post'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.PeriodDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "postPeriod", null);
__decorate([
    (0, common_1.Post)('entries'),
    Can('Create'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.SaveEntryDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('entries/:id'),
    Can('Read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "detail", null);
__decorate([
    (0, common_1.Get)('entries/:id/excel'),
    Can('Read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Query)()),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, general_ledger_dto_1.PeriodDto, Object]),
    __metadata("design:returntype", Promise)
], GeneralLedgerController.prototype, "exportEntry", null);
__decorate([
    (0, common_1.Put)('entries/:id'),
    Can('Create'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, general_ledger_dto_1.SaveEntryDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "update", null);
__decorate([
    (0, common_1.Post)('entries/:id/cancel'),
    (0, common_1.HttpCode)(200),
    Can('Post'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, general_ledger_dto_1.CancelEntryDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "cancel", null);
__decorate([
    (0, common_1.Delete)('entries/:id'),
    (0, common_1.HttpCode)(204),
    Can('Create'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], GeneralLedgerController.prototype, "remove", null);
__decorate([
    (0, common_1.Post)('periods/close'),
    (0, common_1.HttpCode)(204),
    Can('Post'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.PeriodDto]),
    __metadata("design:returntype", Promise)
], GeneralLedgerController.prototype, "close", null);
__decorate([
    (0, common_1.Post)('periods/reopen'),
    (0, common_1.HttpCode)(204),
    Can('Post'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.PeriodDto]),
    __metadata("design:returntype", Promise)
], GeneralLedgerController.prototype, "reopen", null);
__decorate([
    (0, common_1.Get)('trial-balance'),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Balanza de comprobación' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.AccountMovementsDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "trialBalance", null);
__decorate([
    (0, common_1.Get)('trial-balance/export/excel'),
    Can('Read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.AccountMovementsDto, Object]),
    __metadata("design:returntype", Promise)
], GeneralLedgerController.prototype, "exportTrialBalance", null);
__decorate([
    (0, common_1.Get)('balance-sheet'),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Balance general al cierre de to_month' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.AccountMovementsDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "balanceSheet", null);
__decorate([
    (0, common_1.Get)('balance-sheet/export/excel'),
    Can('Read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.AccountMovementsDto, Object]),
    __metadata("design:returntype", Promise)
], GeneralLedgerController.prototype, "exportBalanceSheet", null);
__decorate([
    (0, common_1.Get)('vat'),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'IVA cobrado menos IVA pagado por mes' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.StatementQueryDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "vat", null);
__decorate([
    (0, common_1.Get)('income-statement'),
    Can('Read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.StatementQueryDto]),
    __metadata("design:returntype", void 0)
], GeneralLedgerController.prototype, "incomeStatement", null);
__decorate([
    (0, common_1.Get)('income-statement/export/excel'),
    Can('Read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.StatementQueryDto, Object]),
    __metadata("design:returntype", Promise)
], GeneralLedgerController.prototype, "exportStatement", null);
exports.GeneralLedgerController = GeneralLedgerController = __decorate([
    (0, swagger_1.ApiTags)('General ledger'),
    (0, common_1.Controller)('tenant/general-ledger'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [ledger_setup_service_1.LedgerSetupService,
        ledger_entries_service_1.LedgerEntriesService,
        ledger_reports_service_1.LedgerReportsService])
], GeneralLedgerController);
function sendExcel(res, file) {
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.send(file.buffer);
}
//# sourceMappingURL=general-ledger.controller.js.map