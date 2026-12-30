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
exports.PriceListFilesController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const agent_input_util_1 = require("../../ai/utils/agent-input.util");
const jwt_auth_guard_1 = require("../../auth/jwt-auth.guard");
const require_permissions_decorator_1 = require("../../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../../rbac/guards/permission.guard");
const price_list_version_dto_1 = require("../dto/price-list-version.dto");
const price_updates_constants_1 = require("../price-updates.constants");
const price_list_format_service_1 = require("../services/price-list-format.service");
const price_list_send_service_1 = require("../services/price-list-send.service");
const slow_response_util_1 = require("../utils/slow-response.util");
const READ = [
    { entityType: price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, action: 'Read' },
    { entityType: price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, action: 'ViewMenu' },
    { entityType: price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, action: 'Send' },
];
const FILE_LIMIT = { limits: { fileSize: 10 * 1024 * 1024 } };
let PriceListFilesController = class PriceListFilesController {
    sender;
    formats;
    constructor(sender, formats) {
        this.sender = sender;
        this.formats = formats;
    }
    overview(req) {
        return this.sender.overview(req.user.tenant_id);
    }
    sends(req) {
        return this.sender.logs(req.user.tenant_id);
    }
    async export(listId, query, req, res) {
        const { tenant_id, id } = req.user;
        sendFile(res, await this.sender.download(tenant_id, listId, query.format, query.customer_id ?? null, id ?? null));
    }
    recipients(listId, query, req) {
        return this.sender.recipients(req.user.tenant_id, listId, query);
    }
    send(listId, dto, req) {
        return this.sender.send(req.user.tenant_id, listId, req.user.id ?? null, dto);
    }
    listFormats(listId, req) {
        return this.formats.list(req.user.tenant_id, listId);
    }
    turn(listId, req, dto, files, res) {
        const work = this.formats.turn((0, agent_input_util_1.callerFrom)(req.user), listId, {
            message: dto.message ?? '',
            history: (0, agent_input_util_1.parseHistory)(dto.history),
            layout: dto.layout ? parseLayout(dto.layout) : null,
            customerId: dto.customer_id ?? null,
            files: files ?? [],
        });
        return (0, slow_response_util_1.sendSlowJson)(res, work);
    }
    preview(listId, dto, req) {
        return this.formats.preview(req.user.tenant_id, listId, dto.layout ?? null, dto.customer_id ?? null);
    }
    async render(listId, dto, req, res) {
        sendFile(res, await this.formats.render(req.user.tenant_id, listId, dto.layout, dto.format, dto.customer_id ?? null));
    }
    save(listId, req, dto, sample) {
        return this.formats.save((0, agent_input_util_1.callerFrom)(req.user), listId, {
            layout: parseLayout(dto.layout),
            instructions: dto.instructions ?? '',
            customerId: dto.customer_id ?? null,
            sample: sample ?? null,
        });
    }
    remove(listId, query, req) {
        return this.formats.remove(req.user.tenant_id, listId, query.customer_id ?? null);
    }
};
exports.PriceListFilesController = PriceListFilesController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...READ),
    (0, swagger_1.ApiOperation)({ summary: 'Listas activas con sus productos, clientes, último envío y formato' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], PriceListFilesController.prototype, "overview", null);
__decorate([
    (0, common_1.Get)('sends'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...READ),
    (0, swagger_1.ApiOperation)({ summary: 'Bitácora de descargas y envíos (últimos 200)' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], PriceListFilesController.prototype, "sends", null);
__decorate([
    (0, common_1.Get)(':listId/export'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...READ),
    (0, swagger_1.ApiOperation)({ summary: 'Descargar la lista en uso en PDF o Excel' }),
    __param(0, (0, common_1.Param)('listId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Req)()),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, price_list_version_dto_1.ExportCurrentListDto, Object, Object]),
    __metadata("design:returntype", Promise)
], PriceListFilesController.prototype, "export", null);
__decorate([
    (0, common_1.Get)(':listId/recipients'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Send'),
    (0, swagger_1.ApiOperation)({ summary: 'Clientes con la lista asignada y búsqueda de otros clientes' }),
    __param(0, (0, common_1.Param)('listId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, price_list_version_dto_1.QueryRecipientsDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListFilesController.prototype, "recipients", null);
__decorate([
    (0, common_1.Post)(':listId/send'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Send'),
    (0, swagger_1.ApiOperation)({ summary: 'Enviar la lista en uso por correo (un correo por destinatario, con su formato)' }),
    __param(0, (0, common_1.Param)('listId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, price_list_version_dto_1.SendPriceListDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListFilesController.prototype, "send", null);
__decorate([
    (0, common_1.Get)(':listId/formats'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...READ),
    (0, swagger_1.ApiOperation)({ summary: 'Formatos guardados: el general de la lista y los de cada cliente' }),
    __param(0, (0, common_1.Param)('listId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], PriceListFilesController.prototype, "listFormats", null);
__decorate([
    (0, common_1.Post)(':listId/formats/turn'),
    (0, common_1.HttpCode)(200),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Send'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FilesInterceptor)('files', 3, FILE_LIMIT)),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({ summary: 'Pedirle a la IA un formato, con o sin archivo de ejemplo. No guarda nada' }),
    __param(0, (0, common_1.Param)('listId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.UploadedFiles)()),
    __param(4, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, price_list_version_dto_1.FormatTurnDto, Array, Object]),
    __metadata("design:returntype", Promise)
], PriceListFilesController.prototype, "turn", null);
__decorate([
    (0, common_1.Post)(':listId/formats/preview'),
    (0, common_1.HttpCode)(200),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(...READ),
    (0, swagger_1.ApiOperation)({ summary: 'Vista previa de un formato con los precios en uso' }),
    __param(0, (0, common_1.Param)('listId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, price_list_version_dto_1.PreviewFormatDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListFilesController.prototype, "preview", null);
__decorate([
    (0, common_1.Post)(':listId/formats/render'),
    (0, common_1.HttpCode)(200),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Send'),
    (0, swagger_1.ApiOperation)({ summary: 'Archivo de prueba con un formato sin guardar' }),
    __param(0, (0, common_1.Param)('listId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, price_list_version_dto_1.RenderFormatDto, Object, Object]),
    __metadata("design:returntype", Promise)
], PriceListFilesController.prototype, "render", null);
__decorate([
    (0, common_1.Put)(':listId/formats'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Send'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('sample', FILE_LIMIT)),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({ summary: 'Guardar el formato de la lista o de un cliente, con su ejemplo' }),
    __param(0, (0, common_1.Param)('listId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, price_list_version_dto_1.SaveFormatDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListFilesController.prototype, "save", null);
__decorate([
    (0, common_1.Delete)(':listId/formats'),
    (0, require_permissions_decorator_1.RequirePermission)(price_updates_constants_1.PRICE_UPDATE_ENTITY_CODE, 'Send'),
    (0, swagger_1.ApiOperation)({ summary: 'Quitar un formato y volver al normal' }),
    __param(0, (0, common_1.Param)('listId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, price_list_version_dto_1.QueryFormatDto, Object]),
    __metadata("design:returntype", void 0)
], PriceListFilesController.prototype, "remove", null);
exports.PriceListFilesController = PriceListFilesController = __decorate([
    (0, swagger_1.ApiTags)('Actualización de precio · envío de listas'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/price-updates/lists'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [price_list_send_service_1.PriceListSendService,
        price_list_format_service_1.PriceListFormatService])
], PriceListFilesController);
function parseLayout(raw) {
    try {
        return JSON.parse(raw);
    }
    catch {
        throw new common_1.BadRequestException('El formato no se pudo leer.');
    }
}
function sendFile(res, file) {
    res.setHeader('Content-Type', file.mime);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"; filename*=UTF-8''${encodeURIComponent(file.filename)}`);
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
    res.end(file.buffer);
}
//# sourceMappingURL=price-list-files.controller.js.map