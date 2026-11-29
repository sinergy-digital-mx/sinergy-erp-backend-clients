import { MigrationInterface, QueryRunner } from 'typeorm';

const VERDULERIA_TENANT_ID = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';

/** Planificador semanal. Apagado en todos; prendido solo en Verdulería. */
export class CreatePlanner1797600000000 implements MigrationInterface {
  name = 'CreatePlanner1797600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('planner_placements');
    if (!table) {
      await queryRunner.query(`
        CREATE TABLE planner_placements (
          id char(36) NOT NULL,
          tenant_id varchar(36) NOT NULL,
          sales_order_id char(36) NOT NULL,
          planned_date date NULL,
          sort_order int NOT NULL DEFAULT 0,
          created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          UNIQUE KEY uq_planner_placements_order (tenant_id, sales_order_id),
          KEY idx_planner_placements_day (tenant_id, planned_date, sort_order),
          CONSTRAINT fk_planner_placements_tenant FOREIGN KEY (tenant_id) REFERENCES rbac_tenants (id) ON DELETE CASCADE,
          CONSTRAINT fk_planner_placements_order FOREIGN KEY (sales_order_id) REFERENCES inv_s_sales_orders (id) ON DELETE CASCADE
        )
      `);
    }

    await queryRunner.query(`
      INSERT INTO modules (id, name, code, description, category, sort_order, created_at)
      SELECT UUID(), 'Planificador', 'planner',
        'Acomodo semanal de órdenes antes de mesa de control', 'operations', 45, NOW()
      WHERE NOT EXISTS (SELECT 1 FROM modules WHERE code = 'planner');
    `);
    await queryRunner.query(`
      INSERT INTO entity_registry (code, name)
      SELECT 'Planner', 'Planificador'
      WHERE NOT EXISTS (SELECT 1 FROM entity_registry WHERE code = 'Planner');
    `);
    await queryRunner.query(`
      INSERT INTO rbac_permissions (id, entity_registry_id, module_id, action, description, is_system_permission, created_at, updated_at)
      SELECT UUID(), er.id, m.id, a.action, a.description, 1, NOW(), NOW()
      FROM entity_registry er
      JOIN modules m ON m.code = 'planner'
      JOIN (
        SELECT 'ViewMenu' AS action, 'Ver el planificador' AS description
        UNION ALL SELECT 'Read', 'Consultar el planificador'
        UNION ALL SELECT 'Update', 'Acomodar órdenes en el planificador'
      ) a
      WHERE er.code = 'Planner'
        AND NOT EXISTS (
          SELECT 1 FROM rbac_permissions p
          WHERE p.module_id = m.id AND p.action = a.action
        );
    `);
    await queryRunner.query(`
      INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
      SELECT UUID(), t.id, m.id, 0, NOW()
      FROM rbac_tenants t
      JOIN modules m ON m.code = 'planner'
      WHERE NOT EXISTS (
        SELECT 1 FROM tenant_modules tm
        WHERE tm.tenant_id = t.id AND tm.module_id = m.id
      );
    `);
    await queryRunner.query(`
      INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
      SELECT UUID(), r.id, p.id, NOW()
      FROM rbac_roles r
      JOIN rbac_permissions p ON p.module_id = (SELECT id FROM modules WHERE code = 'planner' LIMIT 1)
      WHERE (r.name = 'Admin' OR r.is_admin = 1)
        AND NOT EXISTS (
          SELECT 1 FROM rbac_role_permissions rp
          WHERE rp.role_id = r.id AND rp.permission_id = p.id
        );
    `);
    await queryRunner.query(`
      UPDATE tenant_modules tm
      JOIN modules m ON m.id = tm.module_id
      SET tm.is_enabled = 1
      WHERE tm.tenant_id = '${VERDULERIA_TENANT_ID}'
        AND m.code = 'planner'
        AND EXISTS (SELECT 1 FROM rbac_tenants t WHERE t.id = '${VERDULERIA_TENANT_ID}');
    `);
    await queryRunner.query(`
      UPDATE users
      SET permissions_version = permissions_version + 1
      WHERE tenant_id = '${VERDULERIA_TENANT_ID}';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS planner_placements`);
    await queryRunner.query(`
      DELETE rp FROM rbac_role_permissions rp
      INNER JOIN rbac_permissions p ON p.id = rp.permission_id
      INNER JOIN modules m ON m.id = p.module_id
      WHERE m.code = 'planner'
    `);
    await queryRunner.query(`
      DELETE p FROM rbac_permissions p
      INNER JOIN modules m ON m.id = p.module_id
      WHERE m.code = 'planner'
    `);
    await queryRunner.query(`
      DELETE tm FROM tenant_modules tm
      INNER JOIN modules m ON m.id = tm.module_id
      WHERE m.code = 'planner'
    `);
    await queryRunner.query(`DELETE FROM modules WHERE code = 'planner'`);
    await queryRunner.query(`
      DELETE er FROM entity_registry er
      LEFT JOIN rbac_permissions p ON p.entity_registry_id = er.id
      WHERE er.code = 'Planner' AND p.id IS NULL
    `);
  }
}
