import { MigrationInterface, QueryRunner } from 'typeorm';

const TABLE = 'inv_s_sales_order_payments';
const COLUMNS: Array<[string, string]> = [
  ['received_currency', 'varchar(3) NULL'],
  ['received_amount', 'decimal(12,2) NULL'],
  ['exchange_rate', 'decimal(12,6) NULL'],
];

/** Lo que entregó el cliente en un pago, cuando no es lo mismo que baja del saldo. Nulo en los pagos de siempre. */
export class SalesOrderPaymentReceived1799360000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [name, type] of COLUMNS) {
      if (!(await queryRunner.hasColumn(TABLE, name))) {
        await queryRunner.query(`ALTER TABLE ${TABLE} ADD COLUMN ${name} ${type}`);
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const [name] of COLUMNS) {
      await queryRunner.query(`ALTER TABLE ${TABLE} DROP COLUMN ${name}`);
    }
  }
}
