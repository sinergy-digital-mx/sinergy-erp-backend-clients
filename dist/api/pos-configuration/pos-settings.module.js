"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PosSettingsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const pos_settings_entity_1 = require("../../entities/pos/pos-settings.entity");
const rbac_module_1 = require("../rbac/rbac.module");
const pos_settings_controller_1 = require("./pos-settings.controller");
const pos_settings_service_1 = require("./services/pos-settings.service");
let PosSettingsModule = class PosSettingsModule {
};
exports.PosSettingsModule = PosSettingsModule;
exports.PosSettingsModule = PosSettingsModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([pos_settings_entity_1.PosSettings]), rbac_module_1.RBACModule],
        controllers: [pos_settings_controller_1.PosSettingsController],
        providers: [pos_settings_service_1.PosSettingsService],
        exports: [pos_settings_service_1.PosSettingsService],
    })
], PosSettingsModule);
//# sourceMappingURL=pos-settings.module.js.map