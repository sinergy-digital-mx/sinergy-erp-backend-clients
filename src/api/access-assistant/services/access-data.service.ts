import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { isReservedRoleName } from '../utils/access-plan.util';
import type {
  AccessPermission,
  AccessRole,
  AccessSnapshot,
  AccessUser,
} from '../access-assistant.types';

type Query = (sql: string, params?: unknown[]) => Promise<any[]>;

/** Lee los accesos de una sola organización. */
@Injectable()
export class AccessDataService {
  constructor(private readonly dataSource: DataSource) {}

  /** `query`: la de la transacción al aplicar; sin ella, la conexión normal. */
  async load(
    tenantId: string,
    query: Query = (sql, params) => this.dataSource.query(sql, params),
  ): Promise<AccessSnapshot> {
    const roleRows = await query(
      `SELECT id, name, description, is_admin, is_system_role FROM rbac_roles WHERE tenant_id = ? ORDER BY name`,
      [tenantId],
    );
    const rolePermissions = await query(
      `SELECT rp.role_id, rp.permission_id
       FROM rbac_role_permissions rp JOIN rbac_roles r ON r.id = rp.role_id
       WHERE r.tenant_id = ?`,
      [tenantId],
    );
    const userRows = await query(
      `SELECT u.id, u.first_name, u.last_name, u.email, s.code AS status
       FROM users u LEFT JOIN user_status s ON s.id = u.status_id
       WHERE u.tenant_id = ? AND COALESCE(s.code, '') <> 'deleted'
       ORDER BY u.first_name, u.last_name`,
      [tenantId],
    );
    const userRoles = await query(
      `SELECT ur.user_id, ur.role_id
       FROM rbac_user_roles ur JOIN rbac_roles r ON r.id = ur.role_id AND r.tenant_id = ur.tenant_id
       WHERE ur.tenant_id = ?`,
      [tenantId],
    );
    const guests = await query(
      `SELECT ur.role_id, COUNT(*) AS total
       FROM rbac_user_roles ur JOIN users u ON u.id = ur.user_id
       WHERE ur.tenant_id = ? AND u.tenant_id <> ur.tenant_id
       GROUP BY ur.role_id`,
      [tenantId],
    );
    const permissionRows = await query(
      `SELECT p.id, p.action, p.description, m.name AS module, m.code AS module_code
       FROM rbac_permissions p
       JOIN modules m ON m.id = p.module_id
       JOIN tenant_modules tm ON tm.module_id = m.id AND tm.tenant_id = ? AND tm.is_enabled = 1
       ORDER BY m.name, p.action`,
      [tenantId],
    );
    // Todos los del sistema, aunque la sección esté apagada: un rol viejo puede traerlos.
    const controlRows = await query(
      `SELECT p.id
       FROM rbac_permissions p
       JOIN entity_registry e ON e.id = p.entity_registry_id
       LEFT JOIN modules m ON m.id = p.module_id
       WHERE (m.code IN ('users', 'roles') OR LOWER(e.code) IN ('user', 'users', 'role', 'roles', 'permission', 'permissions'))
         AND LOWER(p.action) NOT IN ('read', 'leer', 'viewmenu', 'view', 'export', 'download_report')`,
    );

    const roles = new Map<string, AccessRole>(
      roleRows.map((row) => [
        row.id,
        {
          id: row.id,
          name: row.name,
          description: row.description ?? '',
          is_admin: !!Number(row.is_admin),
          locked:
            !!Number(row.is_admin) ||
            !!Number(row.is_system_role) ||
            isReservedRoleName(row.name),
          permission_ids: [],
          guests: Number(
            guests.find((item) => item.role_id === row.id)?.total ?? 0,
          ),
        },
      ]),
    );
    for (const row of rolePermissions)
      roles.get(row.role_id)?.permission_ids.push(row.permission_id);
    const users = new Map<string, AccessUser>(
      userRows.map((row) => [
        row.id,
        {
          id: row.id,
          name:
            [row.first_name, row.last_name].filter(Boolean).join(' ').trim() ||
            row.email ||
            'Sin nombre',
          email: row.email ?? '',
          active: row.status === 'active',
          role_ids: [],
        },
      ]),
    );
    for (const row of userRoles)
      users.get(row.user_id)?.role_ids.push(row.role_id);
    const permissions = new Map<string, AccessPermission>(
      permissionRows.map((row) => [
        row.id,
        {
          id: row.id,
          key: `${row.module_code}:${row.action}`,
          module: row.module,
          module_code: row.module_code,
          label: row.description || row.action,
          is_menu: String(row.action).toLowerCase() === 'viewmenu',
        },
      ]),
    );
    return {
      roles,
      users,
      permissions,
      controlIds: new Set(controlRows.map((row) => row.id)),
    };
  }
}
