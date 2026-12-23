import { MigrationInterface, QueryRunner } from 'typeorm';

const ACTION = 'ViewOperationStats';
const DESCRIPTION = 'Ver las tarjetas de operación de órdenes de venta (para hoy, atrasadas, faltantes, por surtir, en Mesa y listas)';

/** Permiso aparte del resumen de ventas (ViewStats): cada organización decide a qué rol darlo. */
export class AddSalesOrderOperationStatsPermission1799410000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO rbac_permissions
         (id, entity_registry_id, module_id, action, description, is_system_permission, created_at, updated_at)
       SELECT UUID(), base.entity_registry_id, base.module_id, ?, ?, 1, NOW(), NOW()
       FROM rbac_permissions base
       INNER JOIN modules m ON m.id = base.module_id AND m.code = 'sales_orders'
       WHERE base.action = 'ViewStats'
         AND NOT EXISTS (
           SELECT 1 FROM (SELECT module_id, action FROM rbac_permissions) p
           WHERE p.module_id = base.module_id AND p.action = ?
         )`,
      [ACTION, DESCRIPTION, ACTION],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE rp FROM rbac_role_permissions rp
       INNER JOIN rbac_permissions p ON p.id = rp.permission_id
       INNER JOIN modules m ON m.id = p.module_id
       WHERE m.code = 'sales_orders' AND p.action = ?`,
      [ACTION],
    );
    await queryRunner.query(
      `DELETE p FROM rbac_permissions p
       INNER JOIN modules m ON m.id = p.module_id
       WHERE m.code = 'sales_orders' AND p.action = ?`,
      [ACTION],
    );
  }
}
