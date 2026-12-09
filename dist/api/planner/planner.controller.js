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
exports.PlannerController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const tenant_module_validation_guard_1 = require("../auth/tenant-module-validation.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const planner_week_query_dto_1 = require("./dto/planner-week-query.dto");
const update_planner_placements_dto_1 = require("./dto/update-planner-placements.dto");
const planner_service_1 = require("./planner.service");
const planner_shipment_dto_1 = require("./dto/planner-shipment.dto");
let PlannerController = class PlannerController {
    planner;
    constructor(planner) {
        this.planner = planner;
    }
    week(query, req) {
        return this.planner.getWeek(req.user.tenant_id, query.from, query.billing_branch_id);
    }
    save(dto, req) {
        return this.planner.savePlacements(req.user.tenant_id, dto, req.user.id);
    }
    createShipment(dto, req) {
        return this.planner.createShipment(req.user.tenant_id, req.user.id, dto);
    }
    updateShipment(id, dto, req) {
        return this.planner.updateShipment(req.user.tenant_id, id, dto, req.user.id);
    }
    deleteShipment(id, req) {
        return this.planner.deleteShipment(req.user.tenant_id, id, req.user.id);
    }
};
exports.PlannerController = PlannerController;
__decorate([
    (0, common_1.Get)('week'),
    (0, require_permissions_decorator_1.RequireAnyPermissions)({ entityType: 'Planner', action: 'Read' }, { entityType: 'Planner', action: 'ViewMenu' }),
    (0, swagger_1.ApiOperation)({ summary: 'Semana del planificador: bandeja y días' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [planner_week_query_dto_1.PlannerWeekQueryDto, Object]),
    __metadata("design:returntype", void 0)
], PlannerController.prototype, "week", null);
__decorate([
    (0, common_1.Patch)('placements'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Planner', action: 'Update' }),
    (0, swagger_1.ApiOperation)({ summary: 'Acomodar órdenes en un día o devolverlas a la bandeja' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [update_planner_placements_dto_1.UpdatePlannerPlacementsDto, Object]),
    __metadata("design:returntype", void 0)
], PlannerController.prototype, "save", null);
__decorate([
    (0, common_1.Post)('shipments'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Planner', action: 'Update' }),
    (0, swagger_1.ApiOperation)({ summary: 'Crear envío planeado en un día' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [planner_shipment_dto_1.CreatePlannerShipmentDto, Object]),
    __metadata("design:returntype", void 0)
], PlannerController.prototype, "createShipment", null);
__decorate([
    (0, common_1.Patch)('shipments/:id'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Planner', action: 'Update' }),
    (0, swagger_1.ApiOperation)({ summary: 'Editar envío planeado (día, nombre, unidad, chofer)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, planner_shipment_dto_1.UpdatePlannerShipmentDto, Object]),
    __metadata("design:returntype", void 0)
], PlannerController.prototype, "updateShipment", null);
__decorate([
    (0, common_1.Delete)('shipments/:id'),
    (0, require_permissions_decorator_1.RequirePermissions)({ entityType: 'Planner', action: 'Update' }),
    (0, swagger_1.ApiOperation)({ summary: 'Borrar envío planeado (las órdenes quedan en el día)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], PlannerController.prototype, "deleteShipment", null);
exports.PlannerController = PlannerController = __decorate([
    (0, swagger_1.ApiTags)('Planificador'),
    (0, common_1.Controller)('tenant/planner'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, tenant_module_validation_guard_1.TenantModuleValidationGuard, permission_guard_1.PermissionGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [planner_service_1.PlannerService])
], PlannerController);
//# sourceMappingURL=planner.controller.js.map