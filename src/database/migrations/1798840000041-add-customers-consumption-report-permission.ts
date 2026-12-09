import { MigrationInterface, QueryRunner } from 'typeorm';

const VERDULERIA_ID = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';

/**
 * Permiso customers:ConsumptionReport (consumo estimado por producto en la ficha
 * del cliente). Se asigna a todos los roles de Verdulería que hoy pueden ver clientes.
 */
export class AddCustomersConsumptionReportPermission1798840000041 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO rbac_permissions (
        id, entity_registry_id, module_id, action, description,
        is_system_permission, created_at, updated_at
      )
      SELECT
        UUID(),
        COALESCE(
          (
            SELECT p.entity_registry_id
            FROM rbac_permissions p
            WHERE p.module_id = m.id AND LOWER(p.action) = 'read'
            ORDER BY p.created_at
            LIMIT 1
          ),
          (SELECT er.id FROM entity_registry er WHERE LOWER(er.code) = 'customers' LIMIT 1)
        ),
        m.id,
        'ConsumptionReport',
        'Ver el consumo estimado por producto en la ficha del cliente',
        1,
        NOW(),
        NOW()
      FROM modules m
      WHERE m.code = 'customers'
        AND NOT EXISTS (
          SELECT 1 FROM rbac_permissions p
          WHERE p.module_id = m.id AND LOWER(p.action) = 'consumptionreport'
        )
    `);

    await queryRunner.query(`
      INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
      SELECT UUID(), r.id, perm.id, NOW()
      FROM rbac_roles r
      JOIN rbac_permissions perm
        ON perm.module_id = (SELECT id FROM modules WHERE code = 'customers' LIMIT 1)
       AND LOWER(perm.action) = 'consumptionreport'
      WHERE r.tenant_id = '${VERDULERIA_ID}'
        AND EXISTS (
          SELECT 1
          FROM rbac_role_permissions rp
          JOIN rbac_permissions cp ON cp.id = rp.permission_id
          LEFT JOIN modules cm ON cm.id = cp.module_id
          LEFT JOIN entity_registry er ON er.id = cp.entity_registry_id
          WHERE rp.role_id = r.id
            AND LOWER(cp.action) = 'read'
            AND (cm.code = 'customers' OR er.code = 'customers')
        )
        AND NOT EXISTS (
          SELECT 1 FROM rbac_role_permissions existing
          WHERE existing.role_id = r.id AND existing.permission_id = perm.id
        )
    `);

    await queryRunner.query(`
      UPDATE users
      SET permissions_version = COALESCE(permissions_version, 0) + 1
      WHERE tenant_id = '${VERDULERIA_ID}'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE rp
      FROM rbac_role_permissions rp
      INNER JOIN rbac_permissions p ON p.id = rp.permission_id
      INNER JOIN modules m ON m.id = p.module_id
      WHERE m.code = 'customers' AND LOWER(p.action) = 'consumptionreport'
    `);
    await queryRunner.query(`
      DELETE p
      FROM rbac_permissions p
      INNER JOIN modules m ON m.id = p.module_id
      WHERE m.code = 'customers' AND LOWER(p.action) = 'consumptionreport'
    `);
  }
}
