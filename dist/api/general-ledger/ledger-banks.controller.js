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
exports.LedgerBanksController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const slow_response_util_1 = require("../price-updates/utils/slow-response.util");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const general_ledger_dto_1 = require("./dto/general-ledger.dto");
const ledger_banks_service_1 = require("./services/ledger-banks.service");
const ledger_payables_service_1 = require("./services/ledger-payables.service");
const ledger_support_service_1 = require("./services/ledger-support.service");
const Can = (action) => (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'general_ledger', action });
const EXCEL = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
let LedgerBanksController = class LedgerBanksController {
    banks;
    payables;
    support;
    constructor(banks, payables, support) {
        this.banks = banks;
        this.payables = payables;
        this.support = support;
    }
    accounts(req, query) {
        return this.banks.accounts(req.user.tenant_id, query.fiscal_configuration_id);
    }
    setLedgerAccount(req, id, dto) {
        return this.banks.setLedgerAccount(req.user.tenant_id, dto.fiscal_configuration_id, id, dto.account_id ?? null);
    }
    movements(req, id, query) {
        return this.banks.movements(req.user.tenant_id, query.fiscal_configuration_id, id, query.period);
    }
    async exportMovements(req, id, query, res) {
        send(res, EXCEL, await this.banks.exportExcel(req.user.tenant_id, query.fiscal_configuration_id, id, query.period));
    }
    statement(req, id, dto, file, res) {
        if (!file)
            throw new common_1.BadRequestException('Elige el archivo del banco');
        return (0, slow_response_util_1.sendSlowJson)(res, this.banks.importStatement(req.user.tenant_id, req.user.user_id, dto.fiscal_configuration_id, id, file));
    }
    removeImport(req, importId, query) {
        return this.banks.removeImport(req.user.tenant_id, query.fiscal_configuration_id, importId);
    }
    options(req, id, query) {
        return this.banks.options(req.user.tenant_id, query.fiscal_configuration_id, id, query.search);
    }
    link(req, id, dto) {
        return this.banks.link(req.user.tenant_id, dto.fiscal_configuration_id, id, dto.entry_id ?? null);
    }
    createEntries(req, dto) {
        return this.banks.createEntries(req.user.tenant_id, req.user.user_id, dto.fiscal_configuration_id, dto.ids, dto.account_id, dto.concept);
    }
    payablesList(req, query) {
        return this.payables.list(req.user.tenant_id, query.fiscal_configuration_id);
    }
    async exportPayables(req, query, res) {
        send(res, EXCEL, await this.payables.exportExcel(req.user.tenant_id, query.fiscal_configuration_id, query.vendor));
    }
    refund(req, query) {
        return this.support.refund(req.user.tenant_id, query.fiscal_configuration_id, query.period);
    }
    receive(req, dto, files, res) {
        return (0, slow_response_util_1.sendSlowJson)(res, this.support
            .receive(req.user.tenant_id, req.user.user_id, dto.fiscal_configuration_id, dto.period, files)
            .then((results) => ({ results })));
    }
    async zip(req, dto, res) {
        send(res, 'application/zip', await this.support.zip(req.user.tenant_id, dto.fiscal_configuration_id, dto.period, dto.ids ?? []));
    }
    files(req, id) {
        return this.support.entryFiles(req.user.tenant_id, id);
    }
    addFiles(req, id, files) {
        return this.support.addFiles(req.user.tenant_id, req.user.user_id, id, files);
    }
    async file(req, id, res) {
        const { buffer, file } = await this.support.download(req.user.tenant_id, id);
        send(res, file.mime_type, { buffer, filename: encodeURIComponent(file.file_name) });
    }
    removeFile(req, id) {
        return this.support.removeFile(req.user.tenant_id, id);
    }
};
exports.LedgerBanksController = LedgerBanksController;
__decorate([
    (0, common_1.Get)('banks'),
    Can('Read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.FiscalQueryDto]),
    __metadata("design:returntype", void 0)
], LedgerBanksController.prototype, "accounts", null);
__decorate([
    (0, common_1.Put)('banks/:id/ledger-account'),
    Can('Configure'),
    (0, common_1.HttpCode)(204),
    (0, swagger_1.ApiOperation)({ summary: 'Elegir la cuenta contable de un banco' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, general_ledger_dto_1.BankLedgerAccountDto]),
    __metadata("design:returntype", Promise)
], LedgerBanksController.prototype, "setLedgerAccount", null);
__decorate([
    (0, common_1.Get)('banks/:id/movements'),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Movimientos del mes con su póliza y pólizas que no aparecen en el banco' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, general_ledger_dto_1.BankPeriodDto]),
    __metadata("design:returntype", void 0)
], LedgerBanksController.prototype, "movements", null);
__decorate([
    (0, common_1.Get)('banks/:id/movements/export/excel'),
    Can('Read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Query)()),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, general_ledger_dto_1.BankPeriodDto, Object]),
    __metadata("design:returntype", Promise)
], LedgerBanksController.prototype, "exportMovements", null);
__decorate([
    (0, common_1.Post)('banks/:id/statement'),
    Can('Create'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', { limits: { fileSize: 15 * 1024 * 1024 } })),
    (0, swagger_1.ApiOperation)({ summary: 'Subir el Excel, CSV o PDF del banco. Lo que ya estaba no se repite' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.UploadedFile)()),
    __param(4, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, general_ledger_dto_1.FiscalQueryDto, Object, Object]),
    __metadata("design:returntype", Promise)
], LedgerBanksController.prototype, "statement", null);
__decorate([
    (0, common_1.Delete)('banks/imports/:importId'),
    Can('Create'),
    (0, swagger_1.ApiOperation)({ summary: 'Quitar lo que trajo un archivo del banco. No toca las pólizas' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('importId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, general_ledger_dto_1.FiscalQueryDto]),
    __metadata("design:returntype", void 0)
], LedgerBanksController.prototype, "removeImport", null);
__decorate([
    (0, common_1.Get)('bank-movements/:id/options'),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Pólizas a las que podría corresponder un movimiento' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, general_ledger_dto_1.BankOptionsDto]),
    __metadata("design:returntype", void 0)
], LedgerBanksController.prototype, "options", null);
__decorate([
    (0, common_1.Put)('bank-movements/:id/entry'),
    Can('Create'),
    (0, common_1.HttpCode)(204),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, general_ledger_dto_1.BankLinkDto]),
    __metadata("design:returntype", Promise)
], LedgerBanksController.prototype, "link", null);
__decorate([
    (0, common_1.Post)('bank-movements/entries'),
    Can('Create'),
    (0, swagger_1.ApiOperation)({ summary: 'Crear un borrador por movimiento contra la cuenta elegida' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.BankEntriesDto]),
    __metadata("design:returntype", void 0)
], LedgerBanksController.prototype, "createEntries", null);
__decorate([
    (0, common_1.Get)('payables'),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Lo que se debe por proveedor, con vencimientos y saldo contable' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.FiscalQueryDto]),
    __metadata("design:returntype", void 0)
], LedgerBanksController.prototype, "payablesList", null);
__decorate([
    (0, common_1.Get)('payables/export/excel'),
    Can('Read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.PayablesExportDto, Object]),
    __metadata("design:returntype", Promise)
], LedgerBanksController.prototype, "exportPayables", null);
__decorate([
    (0, common_1.Get)('vat-refund'),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Pagos del mes con IVA y qué papel le falta a cada uno' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.PeriodDto]),
    __metadata("design:returntype", void 0)
], LedgerBanksController.prototype, "refund", null);
__decorate([
    (0, common_1.Post)('vat-refund/files'),
    Can('Create'),
    (0, common_1.HttpCode)(200),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('files', 60, { limits: { fileSize: 10 * 1024 * 1024 } })),
    (0, swagger_1.ApiOperation)({ summary: 'Subir juntos XML y comprobantes del banco; cada uno se acomoda en su pago' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.UploadedFiles)()),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.PeriodDto, Array, Object]),
    __metadata("design:returntype", Promise)
], LedgerBanksController.prototype, "receive", null);
__decorate([
    (0, common_1.Post)('vat-refund/zip'),
    Can('Read'),
    (0, common_1.HttpCode)(200),
    (0, swagger_1.ApiOperation)({ summary: 'ZIP con una carpeta por pago: póliza, factura, complemento y comprobante' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.RefundZipDto, Object]),
    __metadata("design:returntype", Promise)
], LedgerBanksController.prototype, "zip", null);
__decorate([
    (0, common_1.Get)('entries/:id/files'),
    Can('Read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], LedgerBanksController.prototype, "files", null);
__decorate([
    (0, common_1.Post)('entries/:id/files'),
    Can('Create'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('files', 10, { limits: { fileSize: 10 * 1024 * 1024 } })),
    (0, swagger_1.ApiOperation)({ summary: 'Agregar comprobantes de pago a una póliza' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.UploadedFiles)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Array]),
    __metadata("design:returntype", void 0)
], LedgerBanksController.prototype, "addFiles", null);
__decorate([
    (0, common_1.Get)('entry-files/:id'),
    Can('Read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], LedgerBanksController.prototype, "file", null);
__decorate([
    (0, common_1.Delete)('entry-files/:id'),
    Can('Create'),
    (0, common_1.HttpCode)(204),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], LedgerBanksController.prototype, "removeFile", null);
exports.LedgerBanksController = LedgerBanksController = __decorate([
    (0, swagger_1.ApiTags)('General ledger'),
    (0, common_1.Controller)('tenant/general-ledger'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [ledger_banks_service_1.LedgerBanksService,
        ledger_payables_service_1.LedgerPayablesService,
        ledger_support_service_1.LedgerSupportService])
], LedgerBanksController);
function send(res, type, file) {
    res.setHeader('Content-Type', type);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.send(file.buffer);
}
//# sourceMappingURL=ledger-banks.controller.js.map