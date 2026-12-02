import { MigrationInterface, QueryRunner } from 'typeorm';

const DIVINO_ID = '54481b63-5516-458d-9bb3-d4e5cb028864';

const SECTIONS = [
  {
    code: 'customer_credit',
    name: 'Crédito del cliente',
    description: 'Pestaña de crédito en la ficha del cliente.',
    category: 'sales',
    divino: 'off' as const,
    actions: [
      ['Read', 'Ver el crédito del cliente'],
      ['Update', 'Editar el crédito del cliente'],
    ],
  },
  {
    code: 'customer_route',
    name: 'Ruta del cliente',
    description: 'Pestaña de ruta en la ficha del cliente.',
    category: 'sales',
    divino: 'off' as const,
    actions: [
      ['Read', 'Ver la ruta del cliente'],
      ['Update', 'Asignar la ruta del cliente'],
    ],
  },
  {
    code: 'customer_sales',
    name: 'Ventas del cliente',
    description: 'Resumen de órdenes y compras en la ficha del cliente.',
    category: 'sales',
    divino: 'off' as const,
    actions: [['Read', 'Ver órdenes y compras del cliente']],
  },
  {
    code: 'customer_contracts',
    name: 'Contratos del cliente',
    description: 'Resumen de contratos en la ficha del cliente.',
    category: 'sales',
    divino: 'contracts' as const,
    actions: [['Read', 'Ver el resumen de contratos del cliente']],
  },
];

/**
 * Crédito, ruta y ventas del cliente quedan apagados en Divino.
 * El resumen de contratos se prende donde el módulo de contratos ya está activo.
 */
export class AddCustomerDetailSectionPermissions1798000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const section of SECTIONS) {
      await queryRunner.query(`
        INSERT INTO modules (id, name, code, description, category, sort_order, created_at)
        SELECT UUID(), '${section.name}', '${section.code}',
          '${section.description}', '${section.category}', 40, NOW()
        WHERE NOT EXISTS (SELECT 1 FROM modules WHERE code = '${section.code}')
      `);

      await queryRunner.query(`
        INSERT INTO entity_registry (code, name)
        SELECT '${section.code}', '${section.name}'
        WHERE NOT EXISTS (SELECT 1 FROM entity_registry WHERE code = '${section.code}')
      `);

      const actionRows = section.actions
        .map(([action, description]) => `SELECT '${action}' AS action, '${description}' AS description`)
        .join(' UNION ALL ');

      await queryRunner.query(`
        INSERT INTO rbac_permissions (
          id, entity_registry_id, module_id, action, description,
          is_system_permission, created_at, updated_at
        )
        SELECT UUID(), er.id, m.id, a.action, a.description, 1, NOW(), NOW()
        FROM entity_registry er
        JOIN modules m ON m.code = '${section.code}'
        JOIN (${actionRows}) a
        WHERE er.code = '${section.code}'
          AND NOT EXISTS (
            SELECT 1 FROM rbac_permissions p
            WHERE p.module_id = m.id AND p.action = a.action
          )
      `);

      const enabledSql =
        section.divino === 'off'
          ? `CASE WHEN t.id = '${DIVINO_ID}' THEN 0 ELSE 1 END`
          : `CASE WHEN EXISTS (
              SELECT 1 FROM tenant_modules tm
              JOIN modules cm ON cm.id = tm.module_id
              WHERE tm.tenant_id = t.id AND cm.code = 'contracts' AND tm.is_enabled = 1
            ) THEN 1 ELSE 0 END`;

      await queryRunner.query(`
        INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
        SELECT UUID(), t.id, m.id, ${enabledSql}, NOW()
        FROM rbac_tenants t
        JOIN modules m ON m.code = '${section.code}'
        WHERE NOT EXISTS (
          SELECT 1 FROM tenant_modules tm
          WHERE tm.tenant_id = t.id AND tm.module_id = m.id
        )
      `);

      await queryRunner.query(`
        INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
        SELECT UUID(), r.id, p.id, NOW()
        FROM rbac_roles r
        JOIN tenant_modules tm ON tm.tenant_id = r.tenant_id AND tm.is_enabled = 1
        JOIN modules m ON m.id = tm.module_id AND m.code = '${section.code}'
        JOIN rbac_permissions p ON p.module_id = m.id
        WHERE EXISTS (
          SELECT 1
          FROM rbac_role_permissions rp
          JOIN rbac_permissions cp ON cp.id = rp.permission_id
          JOIN entity_registry er ON er.id = cp.entity_registry_id
          WHERE rp.role_id = r.id
            AND er.code = 'customers'
            AND LOWER(cp.action) = CASE WHEN p.action = 'Update' THEN 'update' ELSE 'read' END
        )
        AND NOT EXISTS (
          SELECT 1 FROM rbac_role_permissions existing
          WHERE existing.role_id = r.id AND existing.permission_id = p.id
        )
      `);
    }

    await queryRunner.query(`
      UPDATE users
      SET permissions_version = COALESCE(permissions_version, 0) + 1
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const codes = SECTIONS.map((section) => `'${section.code}'`).join(', ');
    await queryRunner.query(`
      DELETE rp FROM rbac_role_permissions rp
      INNER JOIN rbac_permissions p ON p.id = rp.permission_id
      INNER JOIN modules m ON m.id = p.module_id
      WHERE m.code IN (${codes})
    `);
    await queryRunner.query(`
      DELETE tm FROM tenant_modules tm
      INNER JOIN modules m ON m.id = tm.module_id
      WHERE m.code IN (${codes})
    `);
    await queryRunner.query(`
      DELETE p FROM rbac_permissions p
      INNER JOIN modules m ON m.id = p.module_id
      WHERE m.code IN (${codes})
    `);
    await queryRunner.query(`DELETE FROM modules WHERE code IN (${codes})`);
    await queryRunner.query(`DELETE FROM entity_registry WHERE code IN (${codes})`);
  }
}
