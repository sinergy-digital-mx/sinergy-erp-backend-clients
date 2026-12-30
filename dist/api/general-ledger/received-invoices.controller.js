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
exports.ReceivedInvoicesController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const general_ledger_dto_1 = require("./dto/general-ledger.dto");
const received_invoices_service_1 = require("./services/received-invoices.service");
const sat_sync_service_1 = require("./services/sat-sync.service");
const Can = (action) => (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'general_ledger', action });
let ReceivedInvoicesController = class ReceivedInvoicesController {
    received;
    sync;
    constructor(received, sync) {
        this.received = received;
        this.sync = sync;
    }
    async list(req, query) {
        const [connection, invoices] = await Promise.all([
            this.sync.view(req.user.tenant_id, query.fiscal_configuration_id),
            this.received.list(req.user.tenant_id, query.fiscal_configuration_id, query.period),
        ]);
        return { connection, invoices };
    }
    summary(req, query) {
        return this.received.summary(req.user.tenant_id, query.fiscal_configuration_id, query.period);
    }
    connect(req, dto, files) {
        if (!files)
            throw new common_1.BadRequestException('Elige el archivo .cer y el archivo .key');
        return this.sync.connect(req.user.tenant_id, req.user.user_id, dto, {
            certificate: files.certificate?.[0]?.buffer,
            private_key: files.private_key?.[0]?.buffer,
        });
    }
    options(req, dto) {
        return this.sync.setOptions(req.user.tenant_id, dto.fiscal_configuration_id, dto.auto_draft);
    }
    disconnect(req, query) {
        return this.sync.disconnect(req.user.tenant_id, query.fiscal_configuration_id);
    }
    syncNow(req, dto) {
        return this.sync.syncNow(req.user.tenant_id, dto.fiscal_configuration_id);
    }
    preview(req, dto) {
        return this.received.preview(req.user.tenant_id, dto.fiscal_configuration_id, dto.uuids);
    }
    save(req, dto) {
        return this.received.save(req.user.tenant_id, req.user.user_id, dto.fiscal_configuration_id, dto.items);
    }
    dismiss(req, dto) {
        return this.received.dismiss(req.user.tenant_id, dto.fiscal_configuration_id, dto.uuids, dto.dismissed);
    }
    async xml(req, uuid, query, res) {
        const file = await this.received.xml(req.user.tenant_id, query.fiscal_configuration_id, uuid);
        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
        res.send(file.content);
    }
};
exports.ReceivedInvoicesController = ReceivedInvoicesController;
__decorate([
    (0, common_1.Get)(),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Comprobantes recibidos del mes y estado de la conexión con el SAT' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.PeriodDto]),
    __metadata("design:returntype", Promise)
], ReceivedInvoicesController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('summary'),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Emitidas y recibidas del mes por tipo, con sus totales' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.PeriodDto]),
    __metadata("design:returntype", void 0)
], ReceivedInvoicesController.prototype, "summary", null);
__decorate([
    (0, common_1.Post)('connection'),
    Can('Configure'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileFieldsInterceptor)([
        { name: 'certificate', maxCount: 1 },
        { name: 'private_key', maxCount: 1 },
    ], { limits: { fileSize: 32 * 1024 } })),
    (0, swagger_1.ApiOperation)({ summary: 'Conectar con el SAT usando la e.firma. La llave y la contraseña se guardan cifradas' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.UploadedFiles)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.SatConnectionDto, Object]),
    __metadata("design:returntype", void 0)
], ReceivedInvoicesController.prototype, "connect", null);
__decorate([
    (0, common_1.Put)('connection'),
    Can('Configure'),
    (0, common_1.HttpCode)(204),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.SatConnectionOptionsDto]),
    __metadata("design:returntype", Promise)
], ReceivedInvoicesController.prototype, "options", null);
__decorate([
    (0, common_1.Delete)('connection'),
    Can('Configure'),
    (0, common_1.HttpCode)(204),
    (0, swagger_1.ApiOperation)({ summary: 'Borrar la e.firma guardada. Las facturas ya bajadas se quedan' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.FiscalQueryDto]),
    __metadata("design:returntype", Promise)
], ReceivedInvoicesController.prototype, "disconnect", null);
__decorate([
    (0, common_1.Post)('sync'),
    Can('Create'),
    (0, common_1.HttpCode)(200),
    (0, swagger_1.ApiOperation)({ summary: 'Buscar ahora en el SAT y reintentar lo que falló' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.FiscalQueryDto]),
    __metadata("design:returntype", void 0)
], ReceivedInvoicesController.prototype, "syncNow", null);
__decorate([
    (0, common_1.Post)('preview'),
    Can('Create'),
    (0, common_1.HttpCode)(200),
    (0, swagger_1.ApiOperation)({ summary: 'Proponer cuenta y fecha de pago para registrar facturas como gasto. No guarda nada' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.ReceivedUuidsDto]),
    __metadata("design:returntype", void 0)
], ReceivedInvoicesController.prototype, "preview", null);
__decorate([
    (0, common_1.Post)('expenses'),
    Can('Create'),
    (0, swagger_1.ApiOperation)({ summary: 'Crear un borrador por cada factura elegida' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.SaveExpensesDto]),
    __metadata("design:returntype", void 0)
], ReceivedInvoicesController.prototype, "save", null);
__decorate([
    (0, common_1.Post)('dismiss'),
    Can('Create'),
    (0, common_1.HttpCode)(204),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, general_ledger_dto_1.DismissReceivedDto]),
    __metadata("design:returntype", Promise)
], ReceivedInvoicesController.prototype, "dismiss", null);
__decorate([
    (0, common_1.Get)(':uuid/xml'),
    Can('Read'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('uuid', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Query)()),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, general_ledger_dto_1.FiscalQueryDto, Object]),
    __metadata("design:returntype", Promise)
], ReceivedInvoicesController.prototype, "xml", null);
exports.ReceivedInvoicesController = ReceivedInvoicesController = __decorate([
    (0, swagger_1.ApiTags)('General ledger'),
    (0, common_1.Controller)('tenant/general-ledger/received'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [received_invoices_service_1.ReceivedInvoicesService,
        sat_sync_service_1.SatSyncService])
], ReceivedInvoicesController);
//# sourceMappingURL=received-invoices.controller.js.map