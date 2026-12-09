import { MigrationInterface, QueryRunner } from 'typeorm';

const VERDULERIA_TENANT_ID = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';
const MODULE_CODE = 'special_orders';

/**
 * Módulo "Sobre pedido" (special_orders) para prender/apagar la función por organización.
 * - special_orders:Read   → ver etiqueta, avisos y la lista Sobre pedido en Órdenes de Compra.
 * - special_orders:Update → marcar un producto como Sobre pedido.
 * Encendido solo en Verdulería; en las demás queda apagado (se prende desde los módulos de la organización).
 */
export class CreateSpecialOrdersModule1798900000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO modules (id, name, code, description, category, sort_order, created_at)
      SELECT UUID(), 'Sobre pedido', '${MODULE_CODE}',
        'Productos que se compran cuando el cliente los pide: etiqueta, aviso a Compras y lista', 'inventory', 31, NOW()
      WHERE NOT EXISTS (SELECT 1 FROM modules WHERE code = '${MODULE_CODE}');
    `);
    await queryRunner.query(`
      INSERT INTO entity_registry (code, name)
      SELECT 'SpecialOrder', 'Sobre pedido'
      WHERE NOT EXISTS (SELECT 1 FROM entity_registry WHERE code = 'SpecialOrder');
    `);
    await queryRunner.query(`
      INSERT INTO rbac_permissions (
        id, entity_registry_id, module_id, action, description,
        is_system_permission, created_at, updated_at
      )
      SELECT UUID(), er.id, m.id, a.action, a.description, 1, NOW(), NOW()
      FROM entity_registry er
      JOIN modules m ON m.code = '${MODULE_CODE}'
      JOIN (
        SELECT 'Read' AS action, 'Ver productos Sobre pedido, avisos y lista para Compras' AS description
        UNION ALL SELECT 'Update', 'Marcar productos como Sobre pedido'
      ) a
      WHERE er.code = 'SpecialOrder'
        AND NOT EXISTS (
          SELECT 1 FROM rbac_permissions p
          WHERE p.module_id = m.id AND p.action = a.action
        );
    `);

    // Apagado en todas las organizaciones; encendido en Verdulería
    await queryRunner.query(`
      INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
      SELECT UUID(), t.id, m.id, IF(t.id = '${VERDULERIA_TENANT_ID}', 1, 0), NOW()
      FROM rbac_tenants t
      JOIN modules m ON m.code = '${MODULE_CODE}'
      WHERE NOT EXISTS (
        SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id
      );
    `);

    // Admin de cualquier organización: ambos permisos (solo cuentan si el módulo está prendido)
    await queryRunner.query(`
      INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
      SELECT UUID(), pairs.role_id, pairs.permission_id, NOW()
      FROM (
        SELECT DISTINCT r.id AS role_id, p.id AS permission_id
        FROM rbac_roles r
        JOIN rbac_permissions p ON p.module_id = (SELECT id FROM modules WHERE code = '${MODULE_CODE}' LIMIT 1)
        WHERE r.name = 'Admin' OR r.is_admin = 1
      ) pairs
      WHERE NOT EXISTS (
        SELECT 1 FROM rbac_role_permissions rp
        WHERE rp.role_id = pairs.role_id AND rp.permission_id = pairs.permission_id
      )
    `);

    // Verdulería: todos los roles ven Sobre pedido; quien edita productos también puede marcarlo
    await queryRunner.query(`
      INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
      SELECT UUID(), pairs.role_id, pairs.permission_id, NOW()
      FROM (
        SELECT DISTINCT r.id AS role_id, p.id AS permission_id
        FROM rbac_roles r
        JOIN rbac_permissions p ON p.module_id = (SELECT id FROM modules WHERE code = '${MODULE_CODE}' LIMIT 1)
        WHERE r.tenant_id = '${VERDULERIA_TENANT_ID}'
          AND (
            p.action = 'Read'
            OR EXISTS (
              SELECT 1 FROM rbac_role_permissions rp2
              JOIN rbac_permissions p2 ON p2.id = rp2.permission_id
              JOIN entity_registry er2 ON er2.id = p2.entity_registry_id
              WHERE rp2.role_id = r.id AND er2.code = 'Product' AND p2.action = 'Update'
            )
          )
      ) pairs
      WHERE NOT EXISTS (
        SELECT 1 FROM rbac_role_permissions rp
        WHERE rp.role_id = pairs.role_id AND rp.permission_id = pairs.permission_id
      )
    `);

    await queryRunner.query(`
      UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1
      WHERE tenant_id = '${VERDULERIA_TENANT_ID}'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE rp FROM rbac_role_permissions rp
      JOIN rbac_permissions p ON p.id = rp.permission_id
      JOIN modules m ON m.id = p.module_id
      WHERE m.code = '${MODULE_CODE}'
    `);
    await queryRunner.query(`
      DELETE p FROM rbac_permissions p JOIN modules m ON m.id = p.module_id WHERE m.code = '${MODULE_CODE}'
    `);
    await queryRunner.query(`
      DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = '${MODULE_CODE}'
    `);
    await queryRunner.query(`DELETE FROM modules WHERE code = '${MODULE_CODE}'`);
    await queryRunner.query(`DELETE FROM entity_registry WHERE code = 'SpecialOrder'`);
  }
}
