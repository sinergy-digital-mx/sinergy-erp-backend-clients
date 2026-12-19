import { MigrationInterface, QueryRunner } from 'typeorm';

const CODE = 'price_lists_by_branch';
/** La Góndola de la Venecia: Las Palmas y Otay con precios distintos. */
const GONDOLA_TENANT_ID = '172792a7-9d86-4b8c-9014-ad6b92b30359';

/**
 * Listas de precios por sucursal.
 * - product_price_lists.billing_branch_id: NULL = la lista aplica a todas las sucursales (lo de siempre).
 *   Con valor, la lista solo sale en el punto de venta de esa sucursal y va primero (precio por default).
 * - Submódulo «Listas por sucursal» (hijo de Productos): pide/permite la sucursal en la lista y muestra
 *   la columna. Prendido solo para La Góndola; las demás organizaciones no ven nada nuevo.
 */
export class PriceListsByBranch1799290000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const columns: unknown[] = await queryRunner.query(
      `SHOW COLUMNS FROM product_price_lists LIKE 'billing_branch_id'`,
    );
    if (!columns.length) {
      await queryRunner.query(
        `ALTER TABLE product_price_lists ADD COLUMN billing_branch_id VARCHAR(36) NULL,
         ADD KEY idx_price_list_branch (tenant_id, billing_branch_id)`,
      );
    }
    await queryRunner.query(
      `INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
       SELECT UUID(), 'Listas por sucursal', ?, parent.id,
              'Una lista de precios puede ser de una sucursal; en su punto de venta sale primero', parent.category, 31, NOW()
       FROM modules parent
       WHERE parent.code = 'products'
         AND NOT EXISTS (SELECT 1 FROM modules WHERE code = ?)`,
      [CODE, CODE],
    );
    await queryRunner.query(
      `INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
       SELECT UUID(), t.id, m.id, IF(t.id = ?, 1, 0), NOW()
       FROM rbac_tenants t
       JOIN modules m ON m.code = ?
       WHERE NOT EXISTS (SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id)`,
      [GONDOLA_TENANT_ID, CODE],
    );
    await queryRunner.query(
      `UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1 WHERE tenant_id = ?`,
      [GONDOLA_TENANT_ID],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = ?`,
      [CODE],
    );
    await queryRunner.query(`DELETE FROM modules WHERE code = ?`, [CODE]);
    await queryRunner.query(`ALTER TABLE product_price_lists DROP KEY idx_price_list_branch, DROP COLUMN billing_branch_id`);
  }
}
