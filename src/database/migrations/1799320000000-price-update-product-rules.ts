import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Actualización de precio: cómo se calcula el precio de cada producto.
 * Solo aplica a los productos que tengan renglón aquí; los demás siguen con el margen de la lista.
 */
export class PriceUpdateProductRules1799320000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS price_update_product_rules (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        product_id varchar(36) NOT NULL,
        cost_unit varchar(40) NULL,
        cost_divisor decimal(12,4) NOT NULL DEFAULT 1,
        rounding varchar(12) NOT NULL DEFAULT 'cost_unit',
        margins json NULL,
        mirrors json NULL,
        source_product_id varchar(36) NULL,
        source_operation varchar(10) NULL,
        source_value decimal(12,4) NULL,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY price_update_product_rule_unique (tenant_id, product_id),
        KEY price_update_product_rule_source_index (tenant_id, source_product_id),
        CONSTRAINT fk_pu_rule_product FOREIGN KEY (product_id)
          REFERENCES products (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);
    const [col] = await queryRunner.query(
      `SELECT 1 FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'price_list_version_costs' AND COLUMN_NAME = 'note'`,
    );
    if (!col) {
      await queryRunner.query(`ALTER TABLE price_list_version_costs ADD COLUMN note varchar(160) NULL`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE price_list_version_costs DROP COLUMN note`);
    await queryRunner.query(`DROP TABLE IF EXISTS price_update_product_rules`);
  }
}
