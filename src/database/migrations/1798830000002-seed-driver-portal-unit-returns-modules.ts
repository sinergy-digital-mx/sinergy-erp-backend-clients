import { MigrationInterface, QueryRunner } from 'typeorm';

interface ModuleSeed {
  code: string;
  name: string;
  description: string;
  entityCode: string;
  entityName: string;
  actions: Array<[string, string]>;
}

const MODULES: ModuleSeed[] = [
  {
    code: 'driver_portal',
    name: 'Portal del chofer',
    description: 'El chofer ve su envío y reporta cada entrega con evidencia',
    entityCode: 'DriverPortal',
    entityName: 'Portal del chofer',
    actions: [
      ['ViewMenu', 'Ver Mis entregas en el menú'],
      ['Read', 'Ver mi envío asignado y sus órdenes'],
      ['Update', 'Reportar entregas (pre-reporte)'],
    ],
  },
  {
    code: 'unit_returns',
    name: 'Retorno de unidad',
    description: 'Revisión del regreso del camión, aprobación de entregas y cierre del envío',
    entityCode: 'UnitReturn',
    entityName: 'Retorno de unidad',
    actions: [
      ['ViewMenu', 'Ver Retorno de unidad en el menú'],
      ['Read', 'Consultar retornos y reportes del chofer'],
      ['Update', 'Aprobar entregas y cerrar el envío'],
    ],
  },
];

/**
 * Módulos RBAC del Portal del chofer y de Retorno de unidad.
 * - Admin/Direccion: todo.
 * - Roles con Shipping Update: Retorno de unidad completo.
 * - Roles de usuarios chofer (`users.is_driver = 1`): Portal del chofer.
 */
export class SeedDriverPortalUnitReturnsModules1798830000002 implements MigrationInterface {
  name = 'SeedDriverPortalUnitReturnsModules1798830000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const mod of MODULES) {
      await queryRunner.query(
        `
        INSERT INTO modules (id, name, code, description, created_at)
        SELECT UUID(), ?, ?, ?, NOW()
        WHERE NOT EXISTS (SELECT 1 FROM modules WHERE code = ?)
        `,
        [mod.name, mod.code, mod.description, mod.code],
      );
      await queryRunner.query(
        `
        INSERT INTO entity_registry (code, name)
        SELECT ?, ?
        WHERE NOT EXISTS (SELECT 1 FROM entity_registry WHERE code = ?)
        `,
        [mod.entityCode, mod.entityName, mod.entityCode],
      );
      for (const [action, description] of mod.actions) {
        await queryRunner.query(
          `
          INSERT INTO rbac_permissions (
            id, entity_registry_id, module_id, action, description,
            is_system_permission, created_at, updated_at
          )
          SELECT UUID(), er.id, m.id, ?, ?, 1, NOW(), NOW()
          FROM entity_registry er
          JOIN modules m ON m.code = ?
          WHERE er.code = ?
            AND NOT EXISTS (
              SELECT 1 FROM rbac_permissions p
              WHERE p.module_id = m.id AND p.action = ?
            )
          `,
          [action, description, mod.code, mod.entityCode, action],
        );
      }
      await queryRunner.query(
        `
        INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
        SELECT UUID(), t.id, m.id, 1, NOW()
        FROM rbac_tenants t
        JOIN modules m ON m.code = ?
        WHERE NOT EXISTS (
          SELECT 1 FROM tenant_modules tm
          WHERE tm.tenant_id = t.id AND tm.module_id = m.id
        )
        `,
        [mod.code],
      );
      // Admin / Direccion
      await queryRunner.query(
        `
        INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
        SELECT UUID(), r.id, p.id, NOW()
        FROM rbac_roles r
        JOIN rbac_permissions p ON p.module_id = (SELECT id FROM modules WHERE code = ? LIMIT 1)
        WHERE (r.is_admin = 1 OR r.name = 'Admin' OR r.name = 'Direccion')
          AND NOT EXISTS (
            SELECT 1 FROM rbac_role_permissions rp
            WHERE rp.role_id = r.id AND rp.permission_id = p.id
          )
        `,
        [mod.code],
      );
    }

    // Retorno de unidad: roles que ya actualizan envíos.
    await queryRunner.query(`
      INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
      SELECT UUID(), pairs.role_id, pairs.permission_id, NOW()
      FROM (
        SELECT DISTINCT src.role_id, dest.id AS permission_id
        FROM rbac_role_permissions src
        JOIN rbac_permissions sp ON sp.id = src.permission_id AND LOWER(sp.action) = 'update'
        JOIN entity_registry ser ON ser.id = sp.entity_registry_id AND ser.code = 'Shipping'
        JOIN rbac_permissions dest ON dest.module_id = (
          SELECT id FROM modules WHERE code = 'unit_returns' LIMIT 1
        )
      ) pairs
      WHERE NOT EXISTS (
        SELECT 1 FROM rbac_role_permissions rp
        WHERE rp.role_id = pairs.role_id AND rp.permission_id = pairs.permission_id
      )
    `);

    // Portal del chofer: roles asignados a usuarios chofer.
    await queryRunner.query(`
      INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
      SELECT UUID(), pairs.role_id, pairs.permission_id, NOW()
      FROM (
        SELECT DISTINCT ur.role_id, dest.id AS permission_id
        FROM rbac_user_roles ur
        JOIN users u ON u.id = ur.user_id AND u.is_driver = 1
        JOIN rbac_permissions dest ON dest.module_id = (
          SELECT id FROM modules WHERE code = 'driver_portal' LIMIT 1
        )
      ) pairs
      WHERE NOT EXISTS (
        SELECT 1 FROM rbac_role_permissions rp
        WHERE rp.role_id = pairs.role_id AND rp.permission_id = pairs.permission_id
      )
    `);

    await queryRunner.query(`
      UPDATE users
      SET permissions_version = COALESCE(permissions_version, 0) + 1
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const mod of MODULES) {
      await queryRunner.query(
        `
        DELETE rp FROM rbac_role_permissions rp
        INNER JOIN rbac_permissions p ON p.id = rp.permission_id
        INNER JOIN modules m ON m.id = p.module_id
        WHERE m.code = ?
        `,
        [mod.code],
      );
      await queryRunner.query(
        `DELETE FROM tenant_modules WHERE module_id = (SELECT id FROM modules WHERE code = ? LIMIT 1)`,
        [mod.code],
      );
      await queryRunner.query(
        `
        DELETE p FROM rbac_permissions p
        INNER JOIN modules m ON m.id = p.module_id
        WHERE m.code = ?
        `,
        [mod.code],
      );
      await queryRunner.query(`DELETE FROM modules WHERE code = ?`, [mod.code]);
      await queryRunner.query(`DELETE FROM entity_registry WHERE code = ?`, [mod.entityCode]);
    }
  }
}
