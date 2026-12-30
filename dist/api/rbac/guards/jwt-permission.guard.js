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
Object.defineProperty(exports, "__esModule", { value: true });
exports.JwtPermissionGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const require_permissions_decorator_1 = require("../decorators/require-permissions.decorator");
const jwt_permission_util_1 = require("../utils/jwt-permission.util");
let JwtPermissionGuard = class JwtPermissionGuard {
    reflector;
    constructor(reflector) {
        this.reflector = reflector;
    }
    canActivate(context) {
        const user = context.switchToHttp().getRequest().user;
        const can = (permission) => (0, jwt_permission_util_1.userHasJwtPermission)(user, permission.entityType, permission.action);
        for (const target of [context.getHandler(), context.getClass()]) {
            const all = this.reflector.get(require_permissions_decorator_1.PERMISSIONS_KEY, target);
            const any = this.reflector.get(require_permissions_decorator_1.PERMISSIONS_ANY_KEY, target);
            if (!all && !any)
                continue;
            if ((all?.length && !all.every(can)) || (any?.length && !any.some(can))) {
                throw new common_1.ForbiddenException('No tienes permiso para hacer esto. Pídelo a un administrador.');
            }
            return true;
        }
        return true;
    }
};
exports.JwtPermissionGuard = JwtPermissionGuard;
exports.JwtPermissionGuard = JwtPermissionGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector])
], JwtPermissionGuard);
//# sourceMappingURL=jwt-permission.guard.js.map