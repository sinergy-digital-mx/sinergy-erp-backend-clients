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
var AccessChangeService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccessChangeService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const typeorm_1 = require("typeorm");
const audit_log_entity_1 = require("../../../entities/rbac/audit-log.entity");
const permission_cache_service_1 = require("../../rbac/services/permission-cache.service");
const access_card_util_1 = require("../utils/access-card.util");
const access_plan_util_1 = require("../utils/access-plan.util");
const access_data_service_1 = require("./access-data.service");
let AccessChangeService = AccessChangeService_1 = class AccessChangeService {
    dataSource;
    data;
    cache;
    logger = new common_1.Logger(AccessChangeService_1.name);
    constructor(dataSource, data, cache) {
        this.dataSource = dataSource;
        this.data = data;
        this.cache = cache;
    }
    async propose(caller, sessionId, data, plan) {
        (0, access_plan_util_1.checkPlan)(data, caller.userId, plan);
        const card = (0, access_card_util_1.planCard)(data, plan);
        const id = (0, crypto_1.randomUUID)();
        await this.dataSource.query(`INSERT INTO access_assistant_changes (id, session_id, tenant_id, user_id, title, plan, signature)
       VALUES (?, ?, ?, ?, ?, ?, ?)`, [
            id,
            sessionId,
            caller.tenantId,
            caller.userId,
            card.title.slice(0, 255),
            JSON.stringify(plan),
            (0, access_plan_util_1.planSignature)(data, plan),
        ]);
        return {
            type: 'confirm',
            kind: 'access_change',
            ...card,
            payload: { change_id: id },
        };
    }
    async apply(caller, sessionId, changeId) {
        const affected = new Set();
        await this.dataSource.transaction(async (manager) => {
            const query = (sql, params) => manager.query(sql, params);
            await query(`SELECT id FROM rbac_roles WHERE tenant_id = ? FOR UPDATE`, [
                caller.tenantId,
            ]);
            const [change] = await query(`SELECT id, plan, signature, status FROM access_assistant_changes
         WHERE id = ? AND session_id = ? AND tenant_id = ? AND user_id = ? FOR UPDATE`, [changeId, sessionId, caller.tenantId, caller.userId]);
            if (!change)
                throw new common_1.BadRequestException('Este cambio es de una sesión que ya se cerró. Pídelo otra vez.');
            if (change.status !== 'pending')
                throw new common_1.BadRequestException('Este cambio ya se aplicó.');
            const plan = typeof change.plan === 'string' ? JSON.parse(change.plan) : change.plan;
            const data = await this.data.load(caller.tenantId, query);
            (0, access_plan_util_1.checkPlan)(data, caller.userId, plan);
            if ((0, access_plan_util_1.planSignature)(data, plan) !== change.signature) {
                throw new common_1.BadRequestException('Alguien cambió estos accesos después de la tarjeta. Pídelo otra vez para revisarlo.');
            }
            await this.write(manager, caller, data, plan, affected);
            await query(`UPDATE access_assistant_changes SET status = 'applied', applied_at = NOW() WHERE id = ?`, [change.id]);
            if (affected.size) {
                await query(`UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1 WHERE tenant_id = ? AND id IN (?)`, [caller.tenantId, [...affected]]);
            }
        });
        for (const userId of affected) {
            try {
                await this.cache.invalidateUserPermissions(userId, caller.tenantId);
            }
            catch (error) {
                this.logger.warn(`No se pudo limpiar la caché de permisos: ${error?.message}`);
            }
        }
        return affected.size;
    }
    async write(manager, caller, data, plan, affected) {
        const { tenantId } = caller;
        const query = (sql, params) => manager.query(sql, params);
        const addPermissions = async (roleId, ids) => {
            if (!ids.length)
                return;
            await query(`INSERT INTO rbac_role_permissions (id, role_id, permission_id) VALUES ?`, [ids.map((id) => [(0, crypto_1.randomUUID)(), roleId, id])]);
        };
        const setRoles = async (userId, add, remove) => {
            if (remove.length) {
                await query(`DELETE FROM rbac_user_roles WHERE tenant_id = ? AND user_id = ? AND role_id IN (?)`, [tenantId, userId, remove]);
            }
            if (add.length) {
                await query(`INSERT INTO rbac_user_roles (id, user_id, role_id, tenant_id) VALUES ?`, [add.map((id) => [(0, crypto_1.randomUUID)(), userId, id, tenantId])]);
            }
            affected.add(userId);
            for (const roleId of remove)
                await log(audit_log_entity_1.AuditAction.ROLE_UNASSIGNED, { userId, roleId });
            for (const roleId of add)
                await log(audit_log_entity_1.AuditAction.ROLE_ASSIGNED, { userId, roleId });
        };
        const log = (action, entry) => manager.getRepository(audit_log_entity_1.AuditLog).insert({
            action,
            result: audit_log_entity_1.AuditResult.SUCCESS,
            actorId: caller.userId,
            tenantId,
            resourceType: 'access_assistant',
            details: 'Asistente de accesos',
            ...entry,
        });
        switch (plan.kind) {
            case 'create_role': {
                const roleId = (0, crypto_1.randomUUID)();
                await query(`INSERT INTO rbac_roles (id, name, description, is_system_role, is_admin, tenant_id) VALUES (?, ?, ?, 0, 0, ?)`, [roleId, plan.name, plan.description, tenantId]);
                await addPermissions(roleId, plan.permission_ids);
                await log(audit_log_entity_1.AuditAction.ROLE_CREATED, {
                    roleId,
                    metadata: { name: plan.name, permission_ids: plan.permission_ids },
                });
                for (const item of plan.assign)
                    await setRoles(item.user_id, [roleId], item.remove_role_ids);
                return;
            }
            case 'update_role': {
                const before = data.roles.get(plan.role_id);
                if (plan.name !== undefined || plan.description !== undefined) {
                    await query(`UPDATE rbac_roles SET name = ?, description = ? WHERE id = ? AND tenant_id = ?`, [
                        plan.name ?? before.name,
                        plan.description ?? before.description,
                        before.id,
                        tenantId,
                    ]);
                }
                if (plan.remove.length) {
                    await query(`DELETE FROM rbac_role_permissions WHERE role_id = ? AND permission_id IN (?)`, [before.id, plan.remove]);
                }
                await addPermissions(before.id, plan.add);
                await log(audit_log_entity_1.AuditAction.ROLE_UPDATED, {
                    roleId: before.id,
                    metadata: {
                        before: { name: before.name, description: before.description },
                        name: plan.name,
                        description: plan.description,
                        added: plan.add,
                        removed: plan.remove,
                    },
                });
                (0, access_plan_util_1.usersWithRole)(data, before.id).forEach((user) => affected.add(user.id));
                return;
            }
            case 'delete_role': {
                const before = data.roles.get(plan.role_id);
                await query(`DELETE FROM rbac_roles WHERE id = ? AND tenant_id = ? AND is_admin = 0 AND is_system_role = 0`, [before.id, tenantId]);
                await log(audit_log_entity_1.AuditAction.ROLE_DELETED, {
                    roleId: before.id,
                    metadata: {
                        name: before.name,
                        description: before.description,
                        permission_ids: before.permission_ids,
                    },
                });
                return;
            }
            case 'user_roles':
                for (const userId of plan.user_ids)
                    await setRoles(userId, plan.add, plan.remove);
        }
    }
};
exports.AccessChangeService = AccessChangeService;
exports.AccessChangeService = AccessChangeService = AccessChangeService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        access_data_service_1.AccessDataService,
        permission_cache_service_1.PermissionCacheService])
], AccessChangeService);
//# sourceMappingURL=access-change.service.js.map