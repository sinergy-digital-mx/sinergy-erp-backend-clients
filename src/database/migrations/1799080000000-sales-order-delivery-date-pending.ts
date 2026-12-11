import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Orden por faltante: la fecha de entrega la pone Ventas (no se sabe cuándo llega el producto).
 * `delivery_date_pending = 1` mientras Ventas no la define; la columna de fecha sigue siendo obligatoria.
 */
export class SalesOrderDeliveryDatePending1799080000000 implements MigrationInterface {
  name = 'SalesOrderDeliveryDatePending1799080000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('inv_s_sales_orders', 'delivery_date_pending'))) {
      await queryRunner.query(
        `ALTER TABLE inv_s_sales_orders ADD COLUMN delivery_date_pending TINYINT(1) NOT NULL DEFAULT 0`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE inv_s_sales_orders DROP COLUMN delivery_date_pending`);
  }
}
