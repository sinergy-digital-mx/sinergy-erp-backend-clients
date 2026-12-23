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
exports.UserViewSettingsController = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const user_view_setting_entity_1 = require("../../entities/users/user-view-setting.entity");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const request_user_util_1 = require("../../common/utils/request-user.util");
const VIEW_KEY = /^[a-z0-9][a-z0-9-]{1,59}$/;
const MAX_SETTINGS_LENGTH = 20_000;
let UserViewSettingsController = class UserViewSettingsController {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    async get(viewKey, req) {
        const row = await this.repo.findOne({ where: this.key(viewKey, req) });
        return { settings: row?.settings ?? null };
    }
    async save(viewKey, body, req) {
        const settings = body?.settings;
        if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
            throw new common_1.BadRequestException('Configuración no válida');
        }
        if (JSON.stringify(settings).length > MAX_SETTINGS_LENGTH) {
            throw new common_1.BadRequestException('La configuración es demasiado grande');
        }
        const key = this.key(viewKey, req);
        const current = await this.repo.findOne({ where: key });
        await this.repo.save({ ...(current ?? key), settings: settings });
        return { settings };
    }
    key(viewKey, req) {
        if (!VIEW_KEY.test(viewKey))
            throw new common_1.BadRequestException('Vista no válida');
        return { tenant_id: req.user.tenant_id, user_id: (0, request_user_util_1.resolveRequestUserId)(req.user), view_key: viewKey };
    }
};
exports.UserViewSettingsController = UserViewSettingsController;
__decorate([
    (0, common_1.Get)(':viewKey'),
    __param(0, (0, common_1.Param)('viewKey')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], UserViewSettingsController.prototype, "get", null);
__decorate([
    (0, common_1.Put)(':viewKey'),
    __param(0, (0, common_1.Param)('viewKey')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], UserViewSettingsController.prototype, "save", null);
exports.UserViewSettingsController = UserViewSettingsController = __decorate([
    (0, common_1.Controller)('tenant/user-view-settings'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __param(0, (0, typeorm_1.InjectRepository)(user_view_setting_entity_1.UserViewSetting)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], UserViewSettingsController);
//# sourceMappingURL=user-view-settings.controller.js.map