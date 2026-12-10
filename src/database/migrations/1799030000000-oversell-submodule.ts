import { MigrationInterface, QueryRunner } from 'typeorm';

const VERDULERIA_TENANT_ID = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';
const CODE = 'oversell';

/**
 * Submódulo Sobreventa (hijo de Productos): vender más de lo que hay en inventario.
 * Al crear la OV, lo que no alcanza se separa en otra orden marcada como sobreventa
 * (`is_oversell`, `oversell_parent_id`) y Compras recibe el aviso hasta marcarla comprada
 * (`oversell_resolved_at`). Prendido solo en La Verdulería; las demás quedan apagadas.
 */
export class OversellSubmodule1799030000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const add = async (column: string, ddl: string) => {
      const rows: Array<{ n: number }> = await queryRunner.query(
        `SELECT COUNT(*) AS n FROM information_schema.columns
          WHERE table_schema = DATABASE() AND table_name = 'inv_s_sales_orders' AND column_name = ?`,
        [column],
      );
      if (Number(rows[0]?.n ?? 0) === 0) {
        await queryRunner.query(`ALTER TABLE inv_s_sales_orders ADD COLUMN ${column} ${ddl}`);
      }
    };
    await add('is_oversell', 'tinyint NOT NULL DEFAULT 0');
    await add('oversell_parent_id', 'varchar(36) NULL');
    await add('oversell_resolved_at', 'timestamp NULL');
    await add('oversell_resolved_by', 'varchar(36) NULL');

    await queryRunner.query(`
      INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
      SELECT UUID(), 'Sobreventa', '${CODE}', parent.id,
        'Vender más de lo que hay: lo que no alcanza va en otra orden de sobreventa y Compras recibe el aviso',
        parent.category, 33, NOW()
      FROM modules parent
      WHERE parent.code = 'products'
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
    // Las sesiones abiertas refrescan sus submódulos.
    await queryRunner.query(
      `UPDATE users SET permissions_version = permissions_version + 1 WHERE tenant_id = ?`,
      [VERDULERIA_TENANT_ID],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = '${CODE}'`,
    );
    await queryRunner.query(`DELETE FROM modules WHERE code = '${CODE}'`);
    await queryRunner.query(
      'ALTER TABLE inv_s_sales_orders DROP COLUMN is_oversell, DROP COLUMN oversell_parent_id, DROP COLUMN oversell_resolved_at, DROP COLUMN oversell_resolved_by',
    );
  }
}
