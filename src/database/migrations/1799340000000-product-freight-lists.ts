import { MigrationInterface, QueryRunner } from 'typeorm';

const MADERIA_ZONA_NORTE_TENANT_ID = 'afff1757-dbcf-4715-a756-6b22bb2c59d5';
const CODE = 'product_freight';

/** Tabla 2026 B.C.N. del proveedor: flete por pieza con IVA. */
const TIERS = [
  [1, 1358.93], [2, 1066.27], [3, 937.68], [4, 869.51], [5, 845.69],
  [6, 789.92], [7, 756.14], [8, 722.83], [9, 708.06], [10, 689.05],
].map(([pieces, price]) => ({ pieces, price }));

/**
 * Submódulo Flete (hijo de Productos): listas de flete por número de piezas que se activan por producto.
 * Prendido solo en Maderia Zona Norte. Sin permisos propios: usa los de Productos.
 * `freight_list_id` en las líneas marca qué producto lleva flete y cuál es el renglón del flete.
 */
export class ProductFreightLists1799340000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS product_freight_lists (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        name varchar(120) NOT NULL,
        tiers json NOT NULL,
        is_active tinyint(1) NOT NULL DEFAULT 1,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY UQ_freight_list_tenant_name (tenant_id, name),
        CONSTRAINT fk_freight_list_tenant FOREIGN KEY (tenant_id) REFERENCES rbac_tenants (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);
    for (const table of ['products', 'inv_s_sales_order_details', 'inv_s_quotation_details']) {
      if (!(await queryRunner.hasColumn(table, 'freight_list_id'))) {
        await queryRunner.query(`ALTER TABLE ${table} ADD COLUMN freight_list_id varchar(36) NULL`);
      }
    }
    await queryRunner.query(`
      INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
      SELECT UUID(), 'Flete', '${CODE}', parent.id,
        'Listas de flete por número de piezas; el vendedor decide en el punto de venta si se cobra',
        parent.category, 33, NOW()
      FROM modules parent
      WHERE parent.code = 'products'
        AND NOT EXISTS (SELECT 1 FROM modules WHERE code = '${CODE}')
    `);
    await queryRunner.query(`
      INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
      SELECT UUID(), t.id, m.id, IF(t.id = '${MADERIA_ZONA_NORTE_TENANT_ID}', 1, 0), NOW()
      FROM rbac_tenants t
      JOIN modules m ON m.code = '${CODE}'
      WHERE NOT EXISTS (
        SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id
      )
    `);
    await queryRunner.query(
      `INSERT INTO product_freight_lists (id, tenant_id, name, tiers)
       SELECT UUID(), t.id, 'Cubiertas B.C.N. 2026', CAST(? AS JSON) FROM rbac_tenants t
        WHERE t.id = ? AND NOT EXISTS (SELECT 1 FROM product_freight_lists l WHERE l.tenant_id = t.id)`,
      [JSON.stringify(TIERS), MADERIA_ZONA_NORTE_TENANT_ID],
    );
    await queryRunner.query(`
      UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1
      WHERE tenant_id = '${MADERIA_ZONA_NORTE_TENANT_ID}'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = '${CODE}'`);
    await queryRunner.query(`DELETE FROM modules WHERE code = '${CODE}'`);
    for (const table of ['inv_s_quotation_details', 'inv_s_sales_order_details', 'products']) {
      await queryRunner.query(`ALTER TABLE ${table} DROP COLUMN freight_list_id`);
    }
    await queryRunner.query('DROP TABLE IF EXISTS product_freight_lists');
  }
}
