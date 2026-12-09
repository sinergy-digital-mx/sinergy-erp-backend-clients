import { MigrationInterface, QueryRunner } from 'typeorm';

const VERDULERIA_TENANT_ID = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';
const CODE = 'pos_scale';

/**
 * Báscula en el punto de venta (submódulo de Punto de venta) + producto "se pesa".
 * - products.sells_by_weight: al agregarlo en su unidad de kilo, el POS abre "Pesar".
 * - Submódulo pos_scale: prendido solo en La Verdulería; en las demás (ej. Madería) queda apagado
 *   y ni la pestaña ni "Pesar" aparecen aunque vendan por kilo.
 * - En La Verdulería se marcan como "se pesa" los productos que tienen unidad de kilo.
 */
export class PosScaleSubmodule1798990000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const cols: Array<{ COLUMN_NAME: string }> = await queryRunner.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'products' AND COLUMN_NAME = 'sells_by_weight'`,
    );
    if (cols.length === 0) {
      await queryRunner.query('ALTER TABLE `products` ADD COLUMN `sells_by_weight` tinyint NOT NULL DEFAULT 0');
    }

    await queryRunner.query(`
      INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
      SELECT UUID(), 'Báscula', '${CODE}', parent.id,
        'Productos que se pesan: al agregarlos en kilos el punto de venta abre "Pesar" (báscula o a mano)',
        parent.category, 40, NOW()
      FROM modules parent
      WHERE parent.code = 'pos'
        AND NOT EXISTS (SELECT 1 FROM modules WHERE code = '${CODE}');
    `);
    await queryRunner.query(`
      INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
      SELECT UUID(), t.id, m.id, IF(t.id = '${VERDULERIA_TENANT_ID}', 1, 0), NOW()
      FROM rbac_tenants t
      JOIN modules m ON m.code = '${CODE}'
      WHERE NOT EXISTS (
        SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id
      );
    `);

    await queryRunner.query(
      `UPDATE products p
       SET p.sells_by_weight = 1
       WHERE p.tenant_id = ?
         AND EXISTS (
           SELECT 1 FROM product_uoms pu
           JOIN uom_catalog u ON u.id = pu.uom_catalog_id
           WHERE pu.product_id = p.id
             AND LOWER(TRIM(u.name)) IN ('kilo', 'kilos', 'kg', 'kgs', 'kilogramo', 'kilogramos')
         )`,
      [VERDULERIA_TENANT_ID],
    );

    await queryRunner.query(
      `UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1 WHERE tenant_id = ?`,
      [VERDULERIA_TENANT_ID],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = '${CODE}'
    `);
    await queryRunner.query(`DELETE FROM modules WHERE code = '${CODE}'`);
    await queryRunner.query('ALTER TABLE `products` DROP COLUMN `sells_by_weight`');
  }
}
