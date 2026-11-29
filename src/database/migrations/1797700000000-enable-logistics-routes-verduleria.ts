import { MigrationInterface, QueryRunner } from 'typeorm';

const TENANT_ID = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';

/** Prende el catálogo de rutas solo en Verdulería y refresca los permisos del rol Admin. */
export class EnableLogisticsRoutesVerduleria1797700000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
      SELECT UUID(), '${TENANT_ID}', m.id, 1, NOW()
      FROM modules m
      WHERE m.code = 'logistics_routes'
        AND EXISTS (SELECT 1 FROM rbac_tenants t WHERE t.id = '${TENANT_ID}')
        AND NOT EXISTS (
          SELECT 1 FROM tenant_modules tm
          WHERE tm.tenant_id = '${TENANT_ID}' AND tm.module_id = m.id
        )
    `);

    await queryRunner.query(`
      UPDATE tenant_modules tm
      JOIN modules m ON m.id = tm.module_id
      SET tm.is_enabled = 1
      WHERE tm.tenant_id = '${TENANT_ID}'
        AND m.code = 'logistics_routes'
    `);

    await queryRunner.query(`
      INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
      SELECT UUID(), pairs.role_id, pairs.permission_id, NOW()
      FROM (
        SELECT DISTINCT r.id AS role_id, p.id AS permission_id
        FROM rbac_roles r
        JOIN rbac_permissions p ON p.module_id = (
          SELECT id FROM modules WHERE code = 'logistics_routes' LIMIT 1
        )
        WHERE r.tenant_id = '${TENANT_ID}'
          AND (r.name = 'Admin' OR r.is_admin = 1)
      ) pairs
      WHERE NOT EXISTS (
        SELECT 1 FROM rbac_role_permissions rp
        WHERE rp.role_id = pairs.role_id AND rp.permission_id = pairs.permission_id
      )
    `);

    await queryRunner.query(`
      UPDATE users
      SET permissions_version = permissions_version + 1
      WHERE tenant_id = '${TENANT_ID}'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE tenant_modules tm
      JOIN modules m ON m.id = tm.module_id
      SET tm.is_enabled = 0
      WHERE tm.tenant_id = '${TENANT_ID}'
        AND m.code = 'logistics_routes'
    `);
  }
}
