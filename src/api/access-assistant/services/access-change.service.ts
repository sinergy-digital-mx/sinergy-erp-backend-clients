import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource, EntityManager } from 'typeorm';
import {
  AuditAction,
  AuditLog,
  AuditResult,
} from '../../../entities/rbac/audit-log.entity';
import type { AgentCaller, AgentConfirmCard } from '../../ai/agent.types';
import { PermissionCacheService } from '../../rbac/services/permission-cache.service';
import type { AccessPlan, AccessSnapshot } from '../access-assistant.types';
import { planCard } from '../utils/access-card.util';
import {
  checkPlan,
  planSignature,
  usersWithRole,
} from '../utils/access-plan.util';
import { AccessDataService } from './access-data.service';

/**
 * Cambios propuestos por el asistente. El contenido se queda en el servidor: la tarjeta solo lleva su id, así que no se
 * puede alterar desde el navegador. Se aplica completo o no se aplica.
 */
@Injectable()
export class AccessChangeService {
  private readonly logger = new Logger(AccessChangeService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly data: AccessDataService,
    private readonly cache: PermissionCacheService,
  ) {}

  async propose(
    caller: AgentCaller,
    sessionId: string,
    data: AccessSnapshot,
    plan: AccessPlan,
  ): Promise<AgentConfirmCard> {
    checkPlan(data, caller.userId, plan);
    const card = planCard(data, plan);
    const id = randomUUID();
    await this.dataSource.query(
      `INSERT INTO access_assistant_changes (id, session_id, tenant_id, user_id, title, plan, signature)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        sessionId,
        caller.tenantId,
        caller.userId,
        card.title.slice(0, 255),
        JSON.stringify(plan),
        planSignature(data, plan),
      ],
    );
    return {
      type: 'confirm',
      kind: 'access_change',
      ...card,
      payload: { change_id: id },
    };
  }

  /** Regresa a cuántas personas les cambió el acceso. */
  async apply(
    caller: AgentCaller,
    sessionId: string,
    changeId: string,
  ): Promise<number> {
    const affected = new Set<string>();
    await this.dataSource.transaction(async (manager) => {
      const query = (sql: string, params?: unknown[]) =>
        manager.query(sql, params);
      // Los cambios de una organización van uno tras otro: el segundo se revisa contra lo que dejó el primero.
      await query(`SELECT id FROM rbac_roles WHERE tenant_id = ? FOR UPDATE`, [
        caller.tenantId,
      ]);
      const [change] = await query(
        `SELECT id, plan, signature, status FROM access_assistant_changes
         WHERE id = ? AND session_id = ? AND tenant_id = ? AND user_id = ? FOR UPDATE`,
        [changeId, sessionId, caller.tenantId, caller.userId],
      );
      if (!change)
        throw new BadRequestException(
          'Este cambio es de una sesión que ya se cerró. Pídelo otra vez.',
        );
      if (change.status !== 'pending')
        throw new BadRequestException('Este cambio ya se aplicó.');

      const plan: AccessPlan =
        typeof change.plan === 'string' ? JSON.parse(change.plan) : change.plan;
      const data = await this.data.load(caller.tenantId, query);
      checkPlan(data, caller.userId, plan);
      if (planSignature(data, plan) !== change.signature) {
        throw new BadRequestException(
          'Alguien cambió estos accesos después de la tarjeta. Pídelo otra vez para revisarlo.',
        );
      }
      await this.write(manager, caller, data, plan, affected);
      await query(
        `UPDATE access_assistant_changes SET status = 'applied', applied_at = NOW() WHERE id = ?`,
        [change.id],
      );
      if (affected.size) {
        await query(
          `UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1 WHERE tenant_id = ? AND id IN (?)`,
          [caller.tenantId, [...affected]],
        );
      }
    });
    for (const userId of affected) {
      try {
        await this.cache.invalidateUserPermissions(userId, caller.tenantId);
      } catch (error) {
        this.logger.warn(
          `No se pudo limpiar la caché de permisos: ${(error as Error)?.message}`,
        );
      }
    }
    return affected.size;
  }

  private async write(
    manager: EntityManager,
    caller: AgentCaller,
    data: AccessSnapshot,
    plan: AccessPlan,
    affected: Set<string>,
  ): Promise<void> {
    const { tenantId } = caller;
    const query = (sql: string, params?: unknown[]) =>
      manager.query(sql, params);
    const addPermissions = async (roleId: string, ids: string[]) => {
      if (!ids.length) return;
      await query(
        `INSERT INTO rbac_role_permissions (id, role_id, permission_id) VALUES ?`,
        [ids.map((id) => [randomUUID(), roleId, id])],
      );
    };
    const setRoles = async (
      userId: string,
      add: string[],
      remove: string[],
    ) => {
      if (remove.length) {
        await query(
          `DELETE FROM rbac_user_roles WHERE tenant_id = ? AND user_id = ? AND role_id IN (?)`,
          [tenantId, userId, remove],
        );
      }
      if (add.length) {
        await query(
          `INSERT INTO rbac_user_roles (id, user_id, role_id, tenant_id) VALUES ?`,
          [add.map((id) => [randomUUID(), userId, id, tenantId])],
        );
      }
      affected.add(userId);
      for (const roleId of remove)
        await log(AuditAction.ROLE_UNASSIGNED, { userId, roleId });
      for (const roleId of add)
        await log(AuditAction.ROLE_ASSIGNED, { userId, roleId });
    };
    const log = (
      action: AuditAction,
      entry: {
        userId?: string;
        roleId?: string;
        metadata?: Record<string, any>;
      },
    ) =>
      manager.getRepository(AuditLog).insert({
        action,
        result: AuditResult.SUCCESS,
        actorId: caller.userId,
        tenantId,
        resourceType: 'access_assistant',
        details: 'Asistente de accesos',
        ...entry,
      });

    switch (plan.kind) {
      case 'create_role': {
        const roleId = randomUUID();
        await query(
          `INSERT INTO rbac_roles (id, name, description, is_system_role, is_admin, tenant_id) VALUES (?, ?, ?, 0, 0, ?)`,
          [roleId, plan.name, plan.description, tenantId],
        );
        await addPermissions(roleId, plan.permission_ids);
        await log(AuditAction.ROLE_CREATED, {
          roleId,
          metadata: { name: plan.name, permission_ids: plan.permission_ids },
        });
        for (const item of plan.assign)
          await setRoles(item.user_id, [roleId], item.remove_role_ids);
        return;
      }
      case 'update_role': {
        const before = data.roles.get(plan.role_id)!;
        if (plan.name !== undefined || plan.description !== undefined) {
          await query(
            `UPDATE rbac_roles SET name = ?, description = ? WHERE id = ? AND tenant_id = ?`,
            [
              plan.name ?? before.name,
              plan.description ?? before.description,
              before.id,
              tenantId,
            ],
          );
        }
        if (plan.remove.length) {
          await query(
            `DELETE FROM rbac_role_permissions WHERE role_id = ? AND permission_id IN (?)`,
            [before.id, plan.remove],
          );
        }
        await addPermissions(before.id, plan.add);
        await log(AuditAction.ROLE_UPDATED, {
          roleId: before.id,
          metadata: {
            before: { name: before.name, description: before.description },
            name: plan.name,
            description: plan.description,
            added: plan.add,
            removed: plan.remove,
          },
        });
        usersWithRole(data, before.id).forEach((user) => affected.add(user.id));
        return;
      }
      case 'delete_role': {
        const before = data.roles.get(plan.role_id)!;
        await query(
          `DELETE FROM rbac_roles WHERE id = ? AND tenant_id = ? AND is_admin = 0 AND is_system_role = 0`,
          [before.id, tenantId],
        );
        await log(AuditAction.ROLE_DELETED, {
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
}
