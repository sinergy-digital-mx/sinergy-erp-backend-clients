import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Corrección: lo que se pidió era Sobre pedido, no Sobreventa.
 * - Las columnas de la OV pasan a `is_special_order`, `special_order_parent_id`,
 *   `special_order_purchased_at`, `special_order_purchased_by` (orden con productos Sobre pedido).
 * - Se quita el submódulo `oversell`: la llave es el submódulo Sobre pedido (`special_orders`).
 */
export class SpecialOrderSalesSplit1799040000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const has = async (column: string) => {
      const rows: Array<{ n: number }> = await queryRunner.query(
        `SELECT COUNT(*) AS n FROM information_schema.columns
          WHERE table_schema = DATABASE() AND table_name = 'inv_s_sales_orders' AND column_name = ?`,
        [column],
      );
      return Number(rows[0]?.n ?? 0) > 0;
    };
    const renames: Array<[string, string, string]> = [
      ['is_oversell', 'is_special_order', 'tinyint NOT NULL DEFAULT 0'],
      ['oversell_parent_id', 'special_order_parent_id', 'varchar(36) NULL'],
      ['oversell_resolved_at', 'special_order_purchased_at', 'timestamp NULL'],
      ['oversell_resolved_by', 'special_order_purchased_by', 'varchar(36) NULL'],
    ];
    for (const [from, to, ddl] of renames) {
      if (await has(to)) continue;
      if (await has(from)) {
        await queryRunner.query(`ALTER TABLE inv_s_sales_orders CHANGE COLUMN ${from} ${to} ${ddl}`);
      } else {
        await queryRunner.query(`ALTER TABLE inv_s_sales_orders ADD COLUMN ${to} ${ddl}`);
      }
    }
    await queryRunner.query(
      `DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = 'oversell'`,
    );
    await queryRunner.query(`DELETE FROM modules WHERE code = 'oversell'`);
    await queryRunner.query(
      `UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1
        WHERE tenant_id = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05'`,
    );
  }

  public async down(): Promise<void> {
    // Sin vuelta atrás: Sobreventa no se usa.
  }
}
