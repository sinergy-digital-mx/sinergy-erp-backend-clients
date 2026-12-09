"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlannerModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const planner_placement_entity_1 = require("../../entities/planner/planner-placement.entity");
const rbac_1 = require("../../entities/rbac");
const auth_module_1 = require("../auth/auth.module");
const tenant_module_validation_guard_1 = require("../auth/tenant-module-validation.guard");
const rbac_module_1 = require("../rbac/rbac.module");
const shippings_module_1 = require("../shippings/shippings.module");
const planner_controller_1 = require("./planner.controller");
const planner_service_1 = require("./planner.service");
let PlannerModule = class PlannerModule {
};
exports.PlannerModule = PlannerModule;
exports.PlannerModule = PlannerModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([planner_placement_entity_1.PlannerPlacement, rbac_1.TenantModule, rbac_1.Module]),
            auth_module_1.AuthModule,
            rbac_module_1.RBACModule,
            shippings_module_1.ShippingsModule,
        ],
        controllers: [planner_controller_1.PlannerController],
        providers: [planner_service_1.PlannerService, tenant_module_validation_guard_1.TenantModuleValidationGuard],
        exports: [planner_service_1.PlannerService],
    })
], PlannerModule);
//# sourceMappingURL=planner.module.js.map