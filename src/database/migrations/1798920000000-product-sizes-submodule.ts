import { MigrationInterface, QueryRunner } from 'typeorm';

const MADERIA_ZONA_NORTE_TENANT_ID = 'afff1757-dbcf-4715-a756-6b22bb2c59d5';
const CODE = 'product_sizes';

/**
 * Submódulo Tamaños (hijo de Productos): venta por tamaño.
 * Prendido solo en Maderia Zona Norte (la única que vende por tamaño); en las demás queda apagado.
 * Sin permisos propios: editar tamaños sigue pidiendo products:Update.
 */
export class ProductSizesSubmodule1798920000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
      SELECT UUID(), 'Tamaños', '${CODE}', parent.id,
        'Venta por tamaño: un producto con varios tamaños; en el punto de venta se elige el tamaño',
        parent.category, 32, NOW()
      FROM modules parent
      WHERE parent.code = 'products'
        AND NOT EXISTS (SELECT 1 FROM modules WHERE code = '${CODE}');
    `);
    await queryRunner.query(`
      INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
      SELECT UUID(), t.id, m.id, IF(t.id = '${MADERIA_ZONA_NORTE_TENANT_ID}', 1, 0), NOW()
      FROM rbac_tenants t
      JOIN modules m ON m.code = '${CODE}'
      WHERE NOT EXISTS (
        SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id
      );
    `);
    await queryRunner.query(`
      UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1
      WHERE tenant_id = '${MADERIA_ZONA_NORTE_TENANT_ID}'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = '${CODE}'
    `);
    await queryRunner.query(`DELETE FROM modules WHERE code = '${CODE}'`);
  }
}
