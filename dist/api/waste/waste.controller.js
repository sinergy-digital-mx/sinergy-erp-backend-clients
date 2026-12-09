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
exports.WasteController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const tenant_module_validation_guard_1 = require("../auth/tenant-module-validation.guard");
const jwt_permission_util_1 = require("../rbac/utils/jwt-permission.util");
const waste_dto_1 = require("./dto/waste.dto");
const waste_service_1 = require("./waste.service");
let WasteController = class WasteController {
    waste;
    constructor(waste) {
        this.waste = waste;
    }
    list(query, req) {
        this.assertCan(req.user, ['Read', 'ViewMenu'], 'No puedes consultar las mermas');
        return this.waste.list(req.user.tenant_id, query);
    }
    report(query, req) {
        this.assertCan(req.user, ['Read', 'ViewMenu'], 'No puedes consultar las mermas');
        return this.waste.report(req.user.tenant_id, query);
    }
    batches(search, req) {
        this.assertCan(req.user, ['Create'], 'No puedes registrar mermas');
        return this.waste.searchBatches(req.user.tenant_id, search);
    }
    findOne(id, req) {
        this.assertCan(req.user, ['Read', 'ViewMenu'], 'No puedes consultar las mermas');
        return this.waste.findOne(req.user.tenant_id, id);
    }
    create(dto, req) {
        this.assertCan(req.user, ['Create'], 'No puedes registrar mermas');
        return this.waste.createFromInventory(req.user.tenant_id, req.user.id, dto);
    }
    updateResolution(id, dto, req) {
        this.assertCan(req.user, ['Update'], 'No puedes actualizar el seguimiento de mermas');
        return this.waste.updateResolution(req.user.tenant_id, req.user.id, id, dto);
    }
    assertCan(user, actions, message) {
        if (actions.some((action) => (0, jwt_permission_util_1.userHasJwtPermission)(user, 'waste', action))) {
            return;
        }
        throw new common_1.ForbiddenException(message);
    }
};
exports.WasteController = WasteController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Listar mermas con filtros y totales del periodo' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [waste_dto_1.WasteListQueryDto, Object]),
    __metadata("design:returntype", void 0)
], WasteController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('report'),
    (0, swagger_1.ApiOperation)({ summary: 'Reporte de mermas por producto y por mes' }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [waste_dto_1.WasteReportQueryDto, Object]),
    __metadata("design:returntype", void 0)
], WasteController.prototype, "report", null);
__decorate([
    (0, common_1.Get)('batches'),
    (0, swagger_1.ApiOperation)({ summary: 'Buscar lotes con existencia para registrar merma' }),
    __param(0, (0, common_1.Query)('search')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], WasteController.prototype, "batches", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Detalle de una merma' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], WasteController.prototype, "findOne", null);
__decorate([
    (0, common_1.Post)(),
    (0, swagger_1.ApiOperation)({ summary: 'Registrar merma de un lote en inventario' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [waste_dto_1.CreateWasteDto, Object]),
    __metadata("design:returntype", void 0)
], WasteController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(':id/resolution'),
    (0, swagger_1.ApiOperation)({ summary: 'Actualizar el seguimiento con el proveedor' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, waste_dto_1.UpdateWasteResolutionDto, Object]),
    __metadata("design:returntype", void 0)
], WasteController.prototype, "updateResolution", null);
exports.WasteController = WasteController = __decorate([
    (0, swagger_1.ApiTags)('Waste'),
    (0, common_1.Controller)('tenant/waste'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, tenant_module_validation_guard_1.TenantModuleValidationGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [waste_service_1.WasteService])
], WasteController);
//# sourceMappingURL=waste.controller.js.map