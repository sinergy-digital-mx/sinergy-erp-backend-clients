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
exports.ErrorLogsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const tenant_module_validation_guard_1 = require("../auth/tenant-module-validation.guard");
const jwt_permission_util_1 = require("../rbac/utils/jwt-permission.util");
const error_logs_service_1 = require("./error-logs.service");
let ErrorLogsController = class ErrorLogsController {
    errorLogs;
    constructor(errorLogs) {
        this.errorLogs = errorLogs;
    }
    list(req, page, limit, search, from, to, route) {
        this.assertAccess(req);
        return this.errorLogs.list(req.user.tenant_id, {
            page: Number(page) || 1,
            limit: Number(limit) || 25,
            search,
            from: isDate(from) ? from : undefined,
            to: isDate(to) ? to : undefined,
            route: route?.trim() || undefined,
        });
    }
    stats(req) {
        this.assertAccess(req);
        return this.errorLogs.stats(req.user.tenant_id);
    }
    assertAccess(req) {
        const user = req.user;
        if (!user?.tenant_id)
            throw new common_1.ForbiddenException('Sin organización');
        const adminRole = Array.isArray(user.roles) && user.roles.some((role) => role?.isAdmin === true);
        const allowed = !!user.hasAdminRole ||
            adminRole ||
            (0, jwt_permission_util_1.userHasJwtPermission)(user, 'error_logs', 'Read') ||
            (0, jwt_permission_util_1.userHasJwtPermission)(user, 'settings', 'Update') ||
            (0, jwt_permission_util_1.userHasJwtPermission)(user, 'roles', 'Update');
        if (!allowed) {
            throw new common_1.ForbiddenException('No tienes permiso para ver los errores del sistema');
        }
    }
};
exports.ErrorLogsController = ErrorLogsController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Errores del servidor de la organización actual' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('page')),
    __param(2, (0, common_1.Query)('limit')),
    __param(3, (0, common_1.Query)('search')),
    __param(4, (0, common_1.Query)('from')),
    __param(5, (0, common_1.Query)('to')),
    __param(6, (0, common_1.Query)('route')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String, String, String]),
    __metadata("design:returntype", void 0)
], ErrorLogsController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('stats'),
    (0, swagger_1.ApiOperation)({ summary: 'Resumen de errores de la organización actual' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ErrorLogsController.prototype, "stats", null);
exports.ErrorLogsController = ErrorLogsController = __decorate([
    (0, swagger_1.ApiTags)('Errores del sistema'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('tenant/error-logs'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, tenant_module_validation_guard_1.TenantModuleValidationGuard),
    __metadata("design:paramtypes", [error_logs_service_1.ErrorLogsService])
], ErrorLogsController);
function isDate(value) {
    return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value);
}
//# sourceMappingURL=error-logs.controller.js.map