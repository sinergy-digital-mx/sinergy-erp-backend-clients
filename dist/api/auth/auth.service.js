"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var AuthService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const jwt_1 = require("@nestjs/jwt");
const bcrypt = __importStar(require("bcrypt"));
const user_entity_1 = require("../../entities/users/user.entity");
const user_billing_branch_entity_1 = require("../../entities/users/user-billing-branch.entity");
const user_warehouse_assignment_entity_1 = require("../../entities/control-desk/user-warehouse-assignment.entity");
const permission_service_1 = require("../rbac/services/permission.service");
const role_service_1 = require("../rbac/services/role.service");
const user_status_constants_1 = require("../users/user-status.constants");
const pos_user_type_enum_1 = require("../../entities/users/pos-user-type.enum");
const user_email_util_1 = require("../users/user-email.util");
const tenant_submodule_util_1 = require("../rbac/utils/tenant-submodule.util");
let AuthService = AuthService_1 = class AuthService {
    userRepo;
    branchAssignmentRepo;
    warehouseAssignmentRepo;
    jwtService;
    permissionService;
    roleService;
    logger = new common_1.Logger(AuthService_1.name);
    constructor(userRepo, branchAssignmentRepo, warehouseAssignmentRepo, jwtService, permissionService, roleService) {
        this.userRepo = userRepo;
        this.branchAssignmentRepo = branchAssignmentRepo;
        this.warehouseAssignmentRepo = warehouseAssignmentRepo;
        this.jwtService = jwtService;
        this.permissionService = permissionService;
        this.roleService = roleService;
    }
    async login(email, password, organizationId) {
        const normalizedEmail = (0, user_email_util_1.normalizeLoginEmail)(email);
        if (!normalizedEmail || !password) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        const candidates = await this.userRepo.find({
            where: { email: normalizedEmail },
            relations: ['tenant', 'status', 'billing_branch'],
        });
        let user = null;
        for (const candidate of candidates) {
            if (await bcrypt.compare(password, candidate.password)) {
                user = candidate;
                break;
            }
        }
        if (!user) {
            this.logger.warn(`Invalid login for email: ${normalizedEmail}`);
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        if (!(0, user_status_constants_1.isActiveUserStatus)(user.status?.code)) {
            this.logger.warn(`Login blocked for inactive user: ${normalizedEmail}`);
            throw new common_1.UnauthorizedException('Tu cuenta no está activa');
        }
        const organizations = await this.loadUserOrganizations(user);
        let tenantId;
        if (organizationId) {
            if (!organizations.some((org) => org.id === organizationId)) {
                throw new common_1.UnauthorizedException('No tienes acceso a esa organización');
            }
            tenantId = organizationId;
        }
        else if (organizations.length > 1) {
            return { requires_organization: true, organizations };
        }
        else {
            tenantId = organizations[0]?.id ?? user.tenant.id.toString();
        }
        user.last_login_at = new Date();
        await this.userRepo.update({ id: user.id }, { last_login_at: user.last_login_at });
        this.logger.log(`Successful login for user ${normalizedEmail} in tenant ${tenantId}`);
        return this.buildSession(user, tenantId, organizations);
    }
    async refreshToken(userId, tenantId) {
        const user = await this.userRepo.findOne({
            where: { id: userId },
            relations: ['tenant', 'status', 'billing_branch'],
        });
        if (!user) {
            throw new common_1.UnauthorizedException('Invalid user or tenant');
        }
        const organizations = await this.loadUserOrganizations(user);
        if (!organizations.some((org) => org.id === tenantId)) {
            throw new common_1.UnauthorizedException('Invalid user or tenant');
        }
        return this.buildSession(user, tenantId, organizations);
    }
    async switchOrganization(userId, organizationId) {
        return this.refreshToken(userId, organizationId);
    }
    async loadUserOrganizations(user) {
        const rows = await this.userRepo.manager.query(`SELECT t.id, t.name
               FROM rbac_tenants t
              WHERE t.is_active = 1
                AND (t.id = ? OR t.id IN (SELECT ur.tenant_id FROM rbac_user_roles ur WHERE ur.user_id = ?))
              ORDER BY (t.id = ?) DESC, t.name`, [user.tenant_id, user.id, user.tenant_id]);
        return rows.map((row) => ({ id: String(row.id), name: row.name }));
    }
    async buildSession(user, tenantId, organizations) {
        let userRoles = [];
        let userPermissions = [];
        let permissionsByModule = {};
        try {
            userRoles = await this.roleService.getUserRoles(user.id, tenantId);
            userPermissions = await this.permissionService.getUserPermissions(user.id, tenantId);
            permissionsByModule = userPermissions.reduce((acc, perm) => {
                const moduleName = perm.module?.name || 'System';
                if (!acc[moduleName]) {
                    acc[moduleName] = [];
                }
                acc[moduleName].push({
                    id: perm.id,
                    action: perm.action,
                    description: perm.description,
                });
                return acc;
            }, {});
        }
        catch (error) {
            this.logger.error(`Failed to load RBAC data for user ${user.id}: ${error.message}`);
        }
        const permissionsForJwt = this.permissionsForJwt(userPermissions);
        let features = [];
        try {
            features = await (0, tenant_submodule_util_1.loadEnabledSubmodules)((sql, params) => this.userRepo.query(sql, params), tenantId);
        }
        catch (error) {
            this.logger.error(`Failed to load submodules for tenant ${tenantId}: ${error.message}`);
        }
        const payload = {
            sub: user.id,
            email: user.email,
            tenant_id: tenantId,
            status: user.status.code,
            roles: userRoles.map(role => ({
                id: role.id,
                name: role.name,
                isSystemRole: role.is_system_role,
                isAdmin: !!role.is_admin,
            })),
            permissions: permissionsForJwt,
            features,
            permissions_version: user.permissions_version,
            hasAdminRole: userRoles.some(role => role.name === 'Admin'),
            is_crm_admin: Boolean(user.is_crm_admin),
            is_employee: Boolean(user.is_employee),
            permissionCount: userPermissions.length,
            iat: Math.floor(Date.now() / 1000),
        };
        return {
            access_token: this.jwtService.sign(payload),
            user: {
                id: user.id,
                email: user.email,
                tenant_id: tenantId,
                status: user.status.code,
                roles: userRoles.map(role => role.name),
                permissions: permissionsByModule,
                permissions_flat: permissionsForJwt,
                permissions_version: user.permissions_version,
                last_login_at: user.last_login_at,
                organizations,
                ...this.mapPosSessionFields(user),
                ...(await this.loadSessionBranchFields(user.id, tenantId)),
                assigned_warehouses: await this.loadAssignedWarehouses(user.id, tenantId),
            },
        };
    }
    permissionsForJwt(permissions) {
        const keys = new Set();
        for (const permission of permissions) {
            const action = String(permission?.action ?? '').trim();
            if (!action) {
                continue;
            }
            const codes = [permission?.entity_type, permission?.module?.code];
            for (const code of codes) {
                const entity = String(code ?? '').trim().toLowerCase();
                if (entity) {
                    keys.add(`${entity}:${action}`);
                }
            }
        }
        return [...keys];
    }
    async loadSessionBranchFields(userId, tenantId) {
        const assigned_branches = await this.loadAssignedBranches(userId, tenantId);
        const primary = assigned_branches.find((row) => row.is_primary) ?? assigned_branches[0];
        return {
            assigned_branches,
            primary_billing_branch_id: primary?.id ?? null,
            can_switch_branch: assigned_branches.length > 1,
        };
    }
    async loadAssignedBranches(userId, tenantId) {
        const rows = await this.branchAssignmentRepo.find({
            where: { tenant_id: tenantId, user_id: userId },
            relations: ['billing_branch', 'billing_branch.fiscal_configuration'],
        });
        return rows
            .filter((row) => row.billing_branch)
            .sort((a, b) => Number(b.is_primary) - Number(a.is_primary))
            .map((row) => ({
            id: row.billing_branch.id,
            code: row.billing_branch.code,
            city: row.billing_branch.city,
            display_name: [row.billing_branch.code, row.billing_branch.city]
                .filter(Boolean)
                .join(' — '),
            is_primary: Boolean(row.is_primary),
            fiscal_configuration_id: row.billing_branch.fiscal_configuration_id,
            pos_direct_sale: row.billing_branch.pos_direct_sale !== 0,
        }));
    }
    async loadAssignedWarehouses(userId, tenantId) {
        const rows = await this.warehouseAssignmentRepo.find({
            where: { tenant_id: tenantId, user_id: userId },
            relations: ['warehouse', 'warehouse.billing_branch'],
        });
        return rows
            .filter((row) => row.warehouse)
            .map((row) => ({
            id: row.warehouse.id,
            name: row.warehouse.name,
            code: row.warehouse.code,
            billing_branch_id: row.warehouse.billing_branch_id,
            billing_branch: row.warehouse.billing_branch
                ? {
                    id: row.warehouse.billing_branch.id,
                    code: row.warehouse.billing_branch.code,
                    display_name: [
                        row.warehouse.billing_branch.code,
                        row.warehouse.billing_branch.city,
                    ]
                        .filter(Boolean)
                        .join(' — '),
                }
                : null,
        }));
    }
    mapPosSessionFields(user) {
        return {
            is_pos_user: Boolean(user.is_pos_user),
            pos_user_type: user.is_pos_user ? user.pos_user_type : null,
            pos_can_sell: Boolean(user.is_pos_user) && (0, pos_user_type_enum_1.canPosSell)(user.pos_user_type),
            pos_can_collect: Boolean(user.is_pos_user) && (0, pos_user_type_enum_1.canPosCollect)(user.pos_user_type),
            billing_branch_id: user.billing_branch_id ?? null,
            fiscal_configuration_id: user.billing_branch?.fiscal_configuration_id ?? null,
            is_employee: Boolean(user.is_employee),
            is_manager: Boolean(user.is_manager),
            is_crm_admin: Boolean(user.is_crm_admin),
        };
    }
    async refresh(userId, tenantId) {
        return this.refreshToken(userId, tenantId);
    }
    async validateUserWithRBAC(userId, tenantId) {
        const user = await this.userRepo.findOne({
            where: { id: userId },
            relations: ['tenant', 'status'],
        });
        if (!user) {
            return null;
        }
        if (user.tenant.id.toString() !== tenantId) {
            const hasAccess = await this.permissionService.validateUserTenantAccess(userId, tenantId);
            if (!hasAccess) {
                return null;
            }
        }
        const userRoles = await this.roleService.getUserRoles(userId, tenantId);
        const userPermissions = await this.permissionService.getUserPermissions(userId, tenantId);
        return {
            id: user.id,
            email: user.email,
            tenant_id: tenantId,
            status: user.status.code,
            roles: userRoles,
            permissions: userPermissions,
        };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = AuthService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(user_billing_branch_entity_1.UserBillingBranch)),
    __param(2, (0, typeorm_1.InjectRepository)(user_warehouse_assignment_entity_1.UserWarehouseAssignment)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        jwt_1.JwtService,
        permission_service_1.PermissionService,
        role_service_1.RoleService])
], AuthService);
//# sourceMappingURL=auth.service.js.map