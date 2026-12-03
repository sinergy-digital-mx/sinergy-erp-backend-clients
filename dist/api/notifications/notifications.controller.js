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
exports.NotificationsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const tenant_context_service_1 = require("../rbac/services/tenant-context.service");
const notification_dto_1 = require("./dto/notification.dto");
const notifications_constants_1 = require("./notifications.constants");
const notification_rules_service_1 = require("./services/notification-rules.service");
const entityType = notifications_constants_1.NOTIFICATIONS_ENTITY_CODE;
let NotificationsController = class NotificationsController {
    rules;
    tenantContext;
    constructor(rules, tenantContext) {
        this.rules = rules;
        this.tenantContext = tenantContext;
    }
    defaults() {
        return this.rules.defaults();
    }
    list() {
        return this.rules.list(this.tenantId());
    }
    previewDraft(dto) {
        return this.rules.previewDraft(this.tenantId(), dto);
    }
    findOne(id) {
        return this.rules.findOne(this.tenantId(), id);
    }
    create(dto) {
        return this.rules.create(this.tenantId(), this.userId(), dto);
    }
    update(id, dto) {
        return this.rules.update(this.tenantId(), id, dto);
    }
    remove(id) {
        return this.rules.remove(this.tenantId(), id);
    }
    previewRule(id, includeImage) {
        return this.rules.previewRule(this.tenantId(), id, includeImage === 'true' || includeImage === '1');
    }
    sendNow(id) {
        return this.rules.sendNow(this.tenantId(), this.userId(), id);
    }
    deliveries(query) {
        return this.rules.deliveries(this.tenantId(), query);
    }
    composeForContract(contractId) {
        return this.rules.composeForContract(this.tenantId(), contractId);
    }
    sendForContract(contractId, dto) {
        return this.rules.sendForContract(this.tenantId(), this.userId(), contractId, dto);
    }
    tenantId() {
        const tenantId = this.tenantContext.getCurrentTenantId();
        if (!tenantId)
            throw new Error('Se requiere el contexto de la organización');
        return tenantId;
    }
    userId() {
        const userId = this.tenantContext.getCurrentUserId();
        if (!userId)
            throw new Error('Se requiere el contexto de la organización');
        return userId;
    }
};
exports.NotificationsController = NotificationsController;
__decorate([
    (0, common_1.Get)('defaults'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Valores sugeridos (horarios, mensaje, variables)' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], NotificationsController.prototype, "defaults", null);
__decorate([
    (0, common_1.Get)('rules'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Reglas de notificación de la organización' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], NotificationsController.prototype, "list", null);
__decorate([
    (0, common_1.Post)('rules/preview'),
    (0, common_1.HttpCode)(200),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Vista previa con la configuración del editor (no envía)' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [notification_dto_1.PreviewPaymentReminderDto]),
    __metadata("design:returntype", void 0)
], NotificationsController.prototype, "previewDraft", null);
__decorate([
    (0, common_1.Get)('rules/:id'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType, action: 'Read' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], NotificationsController.prototype, "findOne", null);
__decorate([
    (0, common_1.Post)('rules'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType, action: 'Create' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [notification_dto_1.CreateNotificationRuleDto]),
    __metadata("design:returntype", void 0)
], NotificationsController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)('rules/:id'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType, action: 'Update' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, notification_dto_1.UpdateNotificationRuleDto]),
    __metadata("design:returntype", void 0)
], NotificationsController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)('rules/:id'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType, action: 'Delete' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], NotificationsController.prototype, "remove", null);
__decorate([
    (0, common_1.Get)('rules/:id/preview'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Quién recibiría hoy el recordatorio (conteos y totales, no envía)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Query)('include_image')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], NotificationsController.prototype, "previewRule", null);
__decorate([
    (0, common_1.Post)('rules/:id/send-now'),
    (0, common_1.HttpCode)(200),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType, action: 'Send' }),
    (0, swagger_1.ApiOperation)({ summary: 'Enviar ahora a todos los clientes con pagos vencidos' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], NotificationsController.prototype, "sendNow", null);
__decorate([
    (0, common_1.Get)('deliveries'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType, action: 'Read' }),
    (0, swagger_1.ApiOperation)({ summary: 'Historial de envíos (paginado)' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [notification_dto_1.QueryNotificationDeliveriesDto]),
    __metadata("design:returntype", void 0)
], NotificationsController.prototype, "deliveries", null);
__decorate([
    (0, common_1.Get)('payment-reminders/contracts/:contractId'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType, action: 'Send' }),
    (0, swagger_1.ApiOperation)({ summary: 'Datos para el recordatorio de un contrato (cliente, cuotas, mensaje)' }),
    __param(0, (0, common_1.Param)('contractId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], NotificationsController.prototype, "composeForContract", null);
__decorate([
    (0, common_1.Post)('payment-reminders/contracts/:contractId/send'),
    (0, common_1.HttpCode)(200),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType, action: 'Send' }),
    (0, swagger_1.ApiOperation)({ summary: 'Enviar el recordatorio de pago de un contrato' }),
    __param(0, (0, common_1.Param)('contractId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, notification_dto_1.SendContractPaymentReminderDto]),
    __metadata("design:returntype", void 0)
], NotificationsController.prototype, "sendForContract", null);
exports.NotificationsController = NotificationsController = __decorate([
    (0, swagger_1.ApiTags)('Notificaciones'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/notifications'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [notification_rules_service_1.NotificationRulesService,
        tenant_context_service_1.TenantContextService])
], NotificationsController);
//# sourceMappingURL=notifications.controller.js.map