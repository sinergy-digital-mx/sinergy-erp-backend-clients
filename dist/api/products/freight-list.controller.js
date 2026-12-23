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
exports.FreightListController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const permission_guard_1 = require("../rbac/guards/permission.guard");
const require_permissions_decorator_1 = require("../rbac/decorators/require-permissions.decorator");
const freight_list_dto_1 = require("./dto/freight-list.dto");
const freight_list_service_1 = require("./freight-list.service");
let FreightListController = class FreightListController {
    service;
    constructor(service) {
        this.service = service;
    }
    findAll(req) {
        return this.service.findAll(req.user.tenant_id);
    }
    posConfig(req) {
        return this.service.posConfig(req.user.tenant_id);
    }
    create(dto, req) {
        return this.service.create(dto, req.user.tenant_id);
    }
    assign(dto, req) {
        return this.service.assign(dto, req.user.tenant_id);
    }
    update(id, dto, req) {
        return this.service.update(id, dto, req.user.tenant_id);
    }
    remove(id, req) {
        return this.service.remove(id, req.user.tenant_id);
    }
};
exports.FreightListController = FreightListController;
__decorate([
    (0, common_1.Get)(),
    (0, require_permissions_decorator_1.RequirePermission)('Product', 'Read'),
    (0, swagger_1.ApiOperation)({ summary: 'Listas de flete con sus productos' }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], FreightListController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('pos'),
    (0, require_permissions_decorator_1.RequirePermission)('inventory', 'read'),
    (0, swagger_1.ApiOperation)({ summary: 'Flete para el punto de venta: servicio FLETE y listas activas' }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], FreightListController.prototype, "posConfig", null);
__decorate([
    (0, common_1.Post)(),
    (0, require_permissions_decorator_1.RequirePermission)('Product', 'Create'),
    (0, swagger_1.ApiOperation)({ summary: 'Crear lista de flete' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [freight_list_dto_1.SaveFreightListDto, Object]),
    __metadata("design:returntype", void 0)
], FreightListController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)('assign'),
    (0, require_permissions_decorator_1.RequirePermission)('Product', 'Update'),
    (0, swagger_1.ApiOperation)({ summary: 'Activar una lista en varios productos (null la quita)' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [freight_list_dto_1.AssignFreightListDto, Object]),
    __metadata("design:returntype", void 0)
], FreightListController.prototype, "assign", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, require_permissions_decorator_1.RequirePermission)('Product', 'Update'),
    (0, swagger_1.ApiOperation)({ summary: 'Actualizar lista de flete' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, freight_list_dto_1.SaveFreightListDto, Object]),
    __metadata("design:returntype", void 0)
], FreightListController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, require_permissions_decorator_1.RequirePermission)('Product', 'Delete'),
    (0, swagger_1.ApiOperation)({ summary: 'Eliminar lista de flete' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], FreightListController.prototype, "remove", null);
exports.FreightListController = FreightListController = __decorate([
    (0, swagger_1.ApiTags)('Freight Lists'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/freight-lists'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, permission_guard_1.PermissionGuard),
    __metadata("design:paramtypes", [freight_list_service_1.FreightListService])
], FreightListController);
//# sourceMappingURL=freight-list.controller.js.map