import { MigrationInterface, QueryRunner } from 'typeorm';

const CODE = 'purchase_order_ai';
const TENANT_ID = 'afff1757-dbcf-4715-a756-6b22bb2c59d5';
const ROLES = `'Direccion', 'Administración MZN/MFH'`;

/**
 * Crear órdenes de compra con IA: módulo y permiso propios (no cuelgan de `purchase_orders`), prendidos solo en
 * Maderería Zona Norte y dados a Dirección y Administración.
 */
export class PurchaseOrderAiPermission1799700000000 implements MigrationInterface {
  name = 'PurchaseOrderAiPermission1799700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO modules (id, name, code, description, category, sort_order, created_at)
      SELECT UUID(), 'Órdenes de compra con IA', '${CODE}',
        'Crear órdenes de compra desde la factura o cotización del proveedor', 'purchases', 3, NOW()
      WHERE NOT EXISTS (SELECT 1 FROM modules WHERE code = '${CODE}')
    `);
    await queryRunner.query(`
      INSERT INTO entity_registry (code, name)
      SELECT '${CODE}', 'Órdenes de compra con IA'
      WHERE NOT EXISTS (SELECT 1 FROM entity_registry WHERE code = '${CODE}')
    `);
    await queryRunner.query(`
      INSERT INTO rbac_permissions (
        id, entity_registry_id, module_id, action, description, is_system_permission, created_at, updated_at
      )
      SELECT UUID(), er.id, m.id, 'Create', 'Crear órdenes de compra con IA', 1, NOW(), NOW()
      FROM entity_registry er
      JOIN modules m ON m.code = '${CODE}'
      WHERE er.code = '${CODE}'
        AND NOT EXISTS (SELECT 1 FROM rbac_permissions p WHERE p.module_id = m.id AND p.action = 'Create')
    `);
    await queryRunner.query(`
      INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
      SELECT UUID(), t.id, m.id, 1, NOW()
      FROM modules m
      JOIN rbac_tenants t ON t.id = '${TENANT_ID}'
      WHERE m.code = '${CODE}'
        AND NOT EXISTS (SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id)
    `);
    await queryRunner.query(`
      INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
      SELECT UUID(), r.id, p.id, NOW()
      FROM rbac_roles r
      JOIN modules m ON m.code = '${CODE}'
      JOIN rbac_permissions p ON p.module_id = m.id
      WHERE r.tenant_id = '${TENANT_ID}' AND r.name IN (${ROLES})
        AND NOT EXISTS (
          SELECT 1 FROM rbac_role_permissions rp WHERE rp.role_id = r.id AND rp.permission_id = p.id
        )
    `);
    await this.refreshUsers(queryRunner);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE rp FROM rbac_role_permissions rp
      JOIN rbac_permissions p ON p.id = rp.permission_id
      JOIN modules m ON m.id = p.module_id
      WHERE m.code = '${CODE}'
    `);
    await queryRunner.query(`
      DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = '${CODE}'
    `);
    await queryRunner.query(`
      DELETE p FROM rbac_permissions p JOIN modules m ON m.id = p.module_id WHERE m.code = '${CODE}'
    `);
    await queryRunner.query(`DELETE FROM modules WHERE code = '${CODE}'`);
    await queryRunner.query(`DELETE FROM entity_registry WHERE code = '${CODE}'`);
    await this.refreshUsers(queryRunner);
  }

  /** La sesión abierta vuelve a pedir sus permisos. */
  private async refreshUsers(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1 WHERE tenant_id = '${TENANT_ID}'
    `);
  }
}
