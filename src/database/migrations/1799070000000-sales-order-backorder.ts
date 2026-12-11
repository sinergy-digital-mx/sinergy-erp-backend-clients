import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Orden por faltante: cuando la verificación de Mesa de Control encuentra faltante, se crea otra OV
 * con lo que no había, relacionada con la original (`backorder_of_id`, motivo `shortage`).
 */
export class SalesOrderBackorder1799070000000 implements MigrationInterface {
  name = 'SalesOrderBackorder1799070000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('inv_s_sales_orders', 'backorder_of_id'))) {
      await queryRunner.query(
        `ALTER TABLE inv_s_sales_orders
           ADD COLUMN backorder_of_id VARCHAR(36) NULL,
           ADD COLUMN backorder_reason VARCHAR(30) NULL,
           ADD INDEX idx_so_backorder_of (tenant_id, backorder_of_id)`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE inv_s_sales_orders DROP INDEX idx_so_backorder_of, DROP COLUMN backorder_reason, DROP COLUMN backorder_of_id`,
    );
  }
}
