import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Peso real en Mesa de Control: `inv_s_sales_order_details.quantity_ordered` guarda lo que pidió el
 * cliente cuando el almacén entregó otro peso; `quantity` queda con lo entregado (se cobra y factura).
 */
export class SalesOrderDetailQuantityOrdered1799020000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const rows: Array<{ n: number }> = await queryRunner.query(
      `SELECT COUNT(*) AS n FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'inv_s_sales_order_details' AND column_name = 'quantity_ordered'`,
    );
    if (Number(rows[0]?.n ?? 0) === 0) {
      await queryRunner.query(
        'ALTER TABLE inv_s_sales_order_details ADD COLUMN quantity_ordered decimal(12,3) NULL AFTER quantity',
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE inv_s_sales_order_details DROP COLUMN quantity_ordered');
  }
}
