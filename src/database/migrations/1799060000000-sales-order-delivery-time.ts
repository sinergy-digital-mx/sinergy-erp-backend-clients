import { MigrationInterface, QueryRunner } from 'typeorm';

/** Hora de entrega de la orden de venta (opcional). El planificador la muestra en cada tarjeta. */
export class SalesOrderDeliveryTime1799060000000 implements MigrationInterface {
  name = 'SalesOrderDeliveryTime1799060000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const has = await queryRunner.hasColumn('inv_s_sales_orders', 'expected_delivery_time');
    if (!has) {
      await queryRunner.query(
        `ALTER TABLE inv_s_sales_orders ADD COLUMN expected_delivery_time TIME NULL AFTER expected_delivery_date`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE inv_s_sales_orders DROP COLUMN expected_delivery_time`);
  }
}
