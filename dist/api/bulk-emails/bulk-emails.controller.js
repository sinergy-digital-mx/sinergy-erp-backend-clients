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
exports.BulkEmailsController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const bulk_emails_dto_1 = require("./dto/bulk-emails.dto");
const bulk_email_audience_service_1 = require("./services/bulk-email-audience.service");
const bulk_email_campaigns_service_1 = require("./services/bulk-email-campaigns.service");
const bulk_email_events_service_1 = require("./services/bulk-email-events.service");
const bulk_email_settings_service_1 = require("./services/bulk-email-settings.service");
const design_agent_service_1 = require("./services/design-agent.service");
const permission = (action) => ({ entityType: 'bulk_emails', action });
const Can = (action) => (0, require_permissions_decorator_1.RequirePermissions)(permission(action));
let BulkEmailsController = class BulkEmailsController {
    campaigns;
    audience;
    events;
    settings;
    designer;
    constructor(campaigns, audience, events, settings, designer) {
        this.campaigns = campaigns;
        this.audience = audience;
        this.events = events;
        this.settings = settings;
        this.designer = designer;
    }
    getSettings(req) {
        return this.settings.view(req.user.tenant_id);
    }
    saveSettings(dto, req) {
        return this.settings.save(req.user.tenant_id, dto);
    }
    enableTracking(dto, req) {
        return this.settings.enableTracking(req.user.tenant_id, dto.secret);
    }
    disableTracking(req) {
        return this.settings.disableTracking(req.user.tenant_id);
    }
    uploadImage(file, req) {
        return this.settings.uploadImage(req.user.tenant_id, file);
    }
    audienceOptions(req) {
        return this.audience.options(req.user.tenant_id);
    }
    countAudience(dto, req) {
        return this.campaigns.countAudience(req.user.tenant_id, dto);
    }
    preview(dto, req) {
        return this.campaigns.preview(req.user.tenant_id, dto);
    }
    designTurn(dto, req) {
        return this.designer.turn(req.user.tenant_id, dto);
    }
    suppressions(query, req) {
        return this.events.listSuppressions(req.user.tenant_id, query);
    }
    addSuppressions(dto, req) {
        return this.events.addSuppressions(req.user.tenant_id, dto.emails);
    }
    removeSuppression(id, req) {
        return this.events.removeSuppression(req.user.tenant_id, id);
    }
    list(query, req) {
        return this.campaigns.list(req.user.tenant_id, query);
    }
    create(dto, req) {
        return this.campaigns.save(req.user.tenant_id, req.user.id, dto);
    }
    detail(id, req) {
        return this.campaigns.detail(req.user.tenant_id, id);
    }
    update(id, dto, req) {
        return this.campaigns.save(req.user.tenant_id, req.user.id, dto, id);
    }
    remove(id, req) {
        return this.campaigns.remove(req.user.tenant_id, id);
    }
    recipients(id, query, req) {
        return this.campaigns.recipients(req.user.tenant_id, id, query);
    }
    duplicate(id, req) {
        return this.campaigns.duplicate(req.user.tenant_id, req.user.id, id);
    }
    test(id, dto, req) {
        return this.campaigns.sendTest(req.user.tenant_id, id, dto.email);
    }
    launch(id, dto, req) {
        return this.campaigns.launch(req.user.tenant_id, req.user.id, id, dto);
    }
    pause(id, req) {
        return this.campaigns.pause(req.user.tenant_id, id);
    }
    resume(id, req) {
        return this.campaigns.resume(req.user.tenant_id, id);
    }
    cancel(id, req) {
        return this.campaigns.cancel(req.user.tenant_id, id);
    }
};
exports.BulkEmailsController = BulkEmailsController;
__decorate([
    (0, common_1.Get)('settings'),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Datos de la empresa, remitente, tope diario y seguimiento' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "getSettings", null);
__decorate([
    (0, common_1.Put)('settings'),
    Can('Configure'),
    (0, swagger_1.ApiOperation)({ summary: 'Guardar datos de la empresa y tope diario' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [bulk_emails_dto_1.SaveSettingsDto, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "saveSettings", null);
__decorate([
    (0, common_1.Post)('settings/tracking'),
    Can('Configure'),
    (0, swagger_1.ApiOperation)({ summary: 'Activar el seguimiento de entregas en Resend, o con una clave capturada a mano' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [bulk_emails_dto_1.TrackingDto, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "enableTracking", null);
__decorate([
    (0, common_1.Delete)('settings/tracking'),
    Can('Configure'),
    (0, swagger_1.ApiOperation)({ summary: 'Desactivar el seguimiento de entregas' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "disableTracking", null);
__decorate([
    (0, common_1.Post)('images'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)(permission('Create'), permission('Configure')),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', { limits: { fileSize: 2 * 1024 * 1024 } })),
    (0, swagger_1.ApiOperation)({ summary: 'Subir una imagen JPG, PNG o GIF de hasta 2 MB' }),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "uploadImage", null);
__decorate([
    (0, common_1.Get)('audience'),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Grupos de clientes y prospectos que se pueden elegir' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "audienceOptions", null);
__decorate([
    (0, common_1.Post)('audience/count'),
    (0, common_1.HttpCode)(200),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Cuántos lo recibirían y cuántos quedan fuera' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [bulk_emails_dto_1.AudienceDto, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "countAudience", null);
__decorate([
    (0, common_1.Post)('preview'),
    (0, common_1.HttpCode)(200),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Correo armado con datos de ejemplo' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [bulk_emails_dto_1.PreviewDto, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "preview", null);
__decorate([
    (0, common_1.Post)('design/turn'),
    (0, common_1.HttpCode)(200),
    Can('Create'),
    (0, swagger_1.ApiOperation)({ summary: 'Pedirle a la IA el diseño del correo o un cambio. No guarda nada' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [bulk_emails_dto_1.DesignTurnDto, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "designTurn", null);
__decorate([
    (0, common_1.Get)('suppressions'),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Correos que ya no reciben campañas' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [bulk_emails_dto_1.PageQueryDto, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "suppressions", null);
__decorate([
    (0, common_1.Post)('suppressions'),
    Can('Send'),
    (0, swagger_1.ApiOperation)({ summary: 'Agregar correos a la lista de bajas' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [bulk_emails_dto_1.AddSuppressionDto, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "addSuppressions", null);
__decorate([
    (0, common_1.Delete)('suppressions/:id'),
    (0, common_1.HttpCode)(204),
    Can('Send'),
    (0, swagger_1.ApiOperation)({ summary: 'Quitar una baja capturada a mano o por rebote' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "removeSuppression", null);
__decorate([
    (0, common_1.Get)('campaigns'),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Campañas con sus resultados' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [bulk_emails_dto_1.PageQueryDto, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "list", null);
__decorate([
    (0, common_1.Post)('campaigns'),
    Can('Create'),
    (0, swagger_1.ApiOperation)({ summary: 'Crear un borrador' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [bulk_emails_dto_1.SaveCampaignDto, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('campaigns/:id'),
    Can('Read'),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "detail", null);
__decorate([
    (0, common_1.Put)('campaigns/:id'),
    Can('Create'),
    (0, swagger_1.ApiOperation)({ summary: 'Guardar un borrador' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, bulk_emails_dto_1.SaveCampaignDto, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)('campaigns/:id'),
    (0, common_1.HttpCode)(204),
    Can('Create'),
    (0, swagger_1.ApiOperation)({ summary: 'Eliminar un borrador' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "remove", null);
__decorate([
    (0, common_1.Get)('campaigns/:id/recipients'),
    Can('Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Destinatarios y qué pasó con cada uno' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, bulk_emails_dto_1.PageQueryDto, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "recipients", null);
__decorate([
    (0, common_1.Post)('campaigns/:id/duplicate'),
    Can('Create'),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "duplicate", null);
__decorate([
    (0, common_1.Post)('campaigns/:id/test'),
    (0, common_1.HttpCode)(200),
    Can('Send'),
    (0, swagger_1.ApiOperation)({ summary: 'Mandar una prueba a un solo correo' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, bulk_emails_dto_1.TestEmailDto, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "test", null);
__decorate([
    (0, common_1.Post)('campaigns/:id/launch'),
    (0, common_1.HttpCode)(200),
    Can('Send'),
    (0, swagger_1.ApiOperation)({ summary: 'Enviar ahora o programar' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, bulk_emails_dto_1.LaunchDto, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "launch", null);
__decorate([
    (0, common_1.Post)('campaigns/:id/pause'),
    (0, common_1.HttpCode)(200),
    Can('Send'),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "pause", null);
__decorate([
    (0, common_1.Post)('campaigns/:id/resume'),
    (0, common_1.HttpCode)(200),
    Can('Send'),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "resume", null);
__decorate([
    (0, common_1.Post)('campaigns/:id/cancel'),
    (0, common_1.HttpCode)(200),
    Can('Send'),
    (0, swagger_1.ApiOperation)({ summary: 'Programada vuelve a borrador; en curso deja de enviar' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], BulkEmailsController.prototype, "cancel", null);
exports.BulkEmailsController = BulkEmailsController = __decorate([
    (0, swagger_1.ApiTags)('Bulk emails'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/bulk-emails'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [bulk_email_campaigns_service_1.BulkEmailCampaignsService,
        bulk_email_audience_service_1.BulkEmailAudienceService,
        bulk_email_events_service_1.BulkEmailEventsService,
        bulk_email_settings_service_1.BulkEmailSettingsService,
        design_agent_service_1.DesignAgentService])
], BulkEmailsController);
//# sourceMappingURL=bulk-emails.controller.js.map