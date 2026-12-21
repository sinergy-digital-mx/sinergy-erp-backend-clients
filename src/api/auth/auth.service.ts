// src/api/auth/auth.service.ts
import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from '../../entities/users/user.entity';
import { UserBillingBranch } from '../../entities/users/user-billing-branch.entity';
import { UserWarehouseAssignment } from '../../entities/control-desk/user-warehouse-assignment.entity';
import { PermissionService } from '../rbac/services/permission.service';
import { RoleService } from '../rbac/services/role.service';
import { Permission } from '../../entities/rbac/permission.entity';
import { isActiveUserStatus } from '../users/user-status.constants';
import { canPosCollect, canPosSell } from '../../entities/users/pos-user-type.enum';
import { normalizeLoginEmail } from '../users/user-email.util';
import { loadEnabledSubmodules } from '../rbac/utils/tenant-submodule.util';

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name);

    constructor(
        @InjectRepository(User) private userRepo: Repository<User>,
        @InjectRepository(UserBillingBranch)
        private branchAssignmentRepo: Repository<UserBillingBranch>,
        @InjectRepository(UserWarehouseAssignment)
        private warehouseAssignmentRepo: Repository<UserWarehouseAssignment>,
        private jwtService: JwtService,
        private permissionService: PermissionService,
        private roleService: RoleService,
    ) { }

    /**
     * Login por correo. El correo es único en todo el sistema; si el usuario tiene
     * acceso a varias organizaciones (roles en otras), primero se le pide elegir una.
     */
    async login(email: string, password: string, organizationId?: string | null) {
        const normalizedEmail = normalizeLoginEmail(email);
        if (!normalizedEmail || !password) {
            throw new UnauthorizedException('Invalid credentials');
        }

        const candidates = await this.userRepo.find({
            where: { email: normalizedEmail },
            relations: ['tenant', 'status', 'billing_branch'],
        });

        // Mientras existan correos repetidos de antes, gana el que tenga esa contraseña.
        let user: User | null = null;
        for (const candidate of candidates) {
            if (await bcrypt.compare(password, candidate.password)) {
                user = candidate;
                break;
            }
        }

        if (!user) {
            this.logger.warn(`Invalid login for email: ${normalizedEmail}`);
            throw new UnauthorizedException('Invalid credentials');
        }

        if (!isActiveUserStatus(user.status?.code)) {
            this.logger.warn(`Login blocked for inactive user: ${normalizedEmail}`);
            throw new UnauthorizedException('Tu cuenta no está activa');
        }

        const organizations = await this.loadUserOrganizations(user);
        let tenantId: string;
        if (organizationId) {
            if (!organizations.some((org) => org.id === organizationId)) {
                throw new UnauthorizedException('No tienes acceso a esa organización');
            }
            tenantId = organizationId;
        } else if (organizations.length > 1) {
            // El cliente muestra la lista y repite el login con organization_id.
            return { requires_organization: true, organizations };
        } else {
            tenantId = organizations[0]?.id ?? user.tenant.id.toString();
        }

        user.last_login_at = new Date();
        await this.userRepo.update({ id: user.id }, { last_login_at: user.last_login_at });

        this.logger.log(`Successful login for user ${normalizedEmail} in tenant ${tenantId}`);
        return this.buildSession(user, tenantId, organizations);
    }

    /**
     * Refresh user permissions and generate new token
     * Useful when user roles/permissions change during their session
     */
    async refreshToken(userId: string, tenantId: string) {
        const user = await this.userRepo.findOne({
            where: { id: userId },
            relations: ['tenant', 'status', 'billing_branch'],
        });
        if (!user) {
            throw new UnauthorizedException('Invalid user or tenant');
        }

        const organizations = await this.loadUserOrganizations(user);
        if (!organizations.some((org) => org.id === tenantId)) {
            throw new UnauthorizedException('Invalid user or tenant');
        }
        return this.buildSession(user, tenantId, organizations);
    }

    /** Cambia la sesión a otra organización a la que el usuario tiene acceso. */
    async switchOrganization(userId: string, organizationId: string) {
        return this.refreshToken(userId, organizationId);
    }

    /** Organización propia del usuario + las de sus roles (activas). */
    private async loadUserOrganizations(user: User): Promise<{ id: string; name: string }[]> {
        const rows: { id: string; name: string }[] = await this.userRepo.manager.query(
            `SELECT t.id, t.name
               FROM rbac_tenants t
              WHERE t.is_active = 1
                AND (t.id = ? OR t.id IN (SELECT ur.tenant_id FROM rbac_user_roles ur WHERE ur.user_id = ?))
              ORDER BY (t.id = ?) DESC, t.name`,
            [user.tenant_id, user.id, user.tenant_id],
        );
        return rows.map((row) => ({ id: String(row.id), name: row.name }));
    }

    /** Token y datos de sesión para una organización. */
    private async buildSession(
        user: User,
        tenantId: string,
        organizations: { id: string; name: string }[],
    ) {
        let userRoles: any[] = [];
        let userPermissions: any[] = [];
        let permissionsByModule: any = {};

        try {
            userRoles = await this.roleService.getUserRoles(user.id, tenantId);
            userPermissions = await this.permissionService.getUserPermissions(user.id, tenantId);
            permissionsByModule = userPermissions.reduce((acc: any, perm: any) => {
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
        } catch (error) {
            this.logger.error(`Failed to load RBAC data for user ${user.id}: ${error.message}`);
        }

        const permissionsForJwt = this.permissionsForJwt(userPermissions);
        // Submódulos prendidos para la organización (ej. special_orders); la app los usa para mostrar funciones.
        let features: string[] = [];
        try {
            features = await loadEnabledSubmodules((sql, params) => this.userRepo.query(sql, params), tenantId);
        } catch (error) {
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
                /** Rol marcado como administrador (p. ej. «Direccion»), aunque no se llame Admin. */
                isAdmin: !!role.is_admin,
            })),
            permissions: permissionsForJwt,
            features,
            permissions_version: user.permissions_version,
            hasAdminRole: userRoles.some(role => role.name === 'Admin'),
            is_crm_admin: Boolean(user.is_crm_admin),
            // El frontend lee la sesión del token: sin esto un empleado sin módulos no llega a su portal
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

    private permissionsForJwt(permissions: Permission[]): string[] {
        const keys = new Set<string>();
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

    private async loadSessionBranchFields(userId: string, tenantId: string) {
        const assigned_branches = await this.loadAssignedBranches(userId, tenantId);
        const primary = assigned_branches.find((row) => row.is_primary) ?? assigned_branches[0];
        return {
            assigned_branches,
            primary_billing_branch_id: primary?.id ?? null,
            can_switch_branch: assigned_branches.length > 1,
        };
    }

    private async loadAssignedBranches(userId: string, tenantId: string) {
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

    private async loadAssignedWarehouses(userId: string, tenantId: string) {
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

    private mapPosSessionFields(user: User) {
        return {
            is_pos_user: Boolean(user.is_pos_user),
            pos_user_type: user.is_pos_user ? user.pos_user_type : null,
            pos_can_sell: Boolean(user.is_pos_user) && canPosSell(user.pos_user_type),
            pos_can_collect:
                Boolean(user.is_pos_user) && canPosCollect(user.pos_user_type),
            billing_branch_id: user.billing_branch_id ?? null,
            fiscal_configuration_id:
                user.billing_branch?.fiscal_configuration_id ?? null,
            is_employee: Boolean(user.is_employee),
            is_manager: Boolean(user.is_manager),
            is_crm_admin: Boolean(user.is_crm_admin),
        };
    }

    /**
     * Refresh endpoint - generates new token with current permissions
     * Extracts user info from existing JWT and generates new token with latest permissions_version
     */
    async refresh(userId: string, tenantId: string) {
        return this.refreshToken(userId, tenantId);
    }

    /**
     * Validate user and load their RBAC context
     * Used by guards and middleware
     */
    async validateUserWithRBAC(userId: string, tenantId: string) {
        const user = await this.userRepo.findOne({
            where: { id: userId },
            relations: ['tenant', 'status'],
        });

        if (!user) {
            return null;
        }

        // Validate tenant access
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
}
