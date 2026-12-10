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
exports.PosSettingsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const pos_settings_service_1 = require("./services/pos-settings.service");
const update_pos_settings_dto_1 = require("./dto/update-pos-settings.dto");
let PosSettingsController = class PosSettingsController {
    settings;
    constructor(settings) {
        this.settings = settings;
    }
    get(req) {
        return this.settings.get(req.user.tenant_id ?? req.user.tenantId);
    }
    update(dto, req) {
        return this.settings.update(req.user.tenant_id ?? req.user.tenantId, req.user.id ?? req.user.user_id, dto);
    }
};
exports.PosSettingsController = PosSettingsController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Configuración del punto de venta (la leen el POS y el producto)' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], PosSettingsController.prototype, "get", null);
__decorate([
    (0, common_1.Put)(),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'settings', action: 'ViewMenu' }),
    (0, swagger_1.ApiOperation)({ summary: 'Cambiar la configuración del punto de venta' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [update_pos_settings_dto_1.UpdatePosSettingsDto, Object]),
    __metadata("design:returntype", void 0)
], PosSettingsController.prototype, "update", null);
exports.PosSettingsController = PosSettingsController = __decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    (0, common_1.Controller)('tenant/pos-settings'),
    (0, swagger_1.ApiTags)('POS settings'),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [pos_settings_service_1.PosSettingsService])
], PosSettingsController);
//# sourceMappingURL=pos-settings.controller.js.map