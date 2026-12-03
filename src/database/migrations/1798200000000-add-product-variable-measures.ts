import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Productos que se venden por medida (p. ej. covers): bandera y medidas habilitadas en el
 * producto, y la medida vendida en cada línea de orden de venta y cotización.
 */
export class AddProductVariableMeasures1798200000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.addColumn(queryRunner, 'products', 'sells_by_measure', 'tinyint NOT NULL DEFAULT 0');
    await this.addColumn(queryRunner, 'products', 'measure_options', 'json NULL');
    await this.addColumn(queryRunner, 'inv_s_sales_order_details', 'measure', 'decimal(12,3) NULL');
    await this.addColumn(queryRunner, 'inv_s_quotation_details', 'measure', 'decimal(12,3) NULL');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE `inv_s_quotation_details` DROP COLUMN `measure`');
    await queryRunner.query('ALTER TABLE `inv_s_sales_order_details` DROP COLUMN `measure`');
    await queryRunner.query('ALTER TABLE `products` DROP COLUMN `measure_options`');
    await queryRunner.query('ALTER TABLE `products` DROP COLUMN `sells_by_measure`');
  }

  private async addColumn(queryRunner: QueryRunner, table: string, column: string, definition: string): Promise<void> {
    const rows: Array<{ COLUMN_NAME: string }> = await queryRunner.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [table, column],
    );
    if (rows.length > 0) return;
    await queryRunner.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
  }
}
