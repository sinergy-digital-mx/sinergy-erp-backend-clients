import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Por razón social: valor inicial de «Mesa de control» y «Requiere envío» al crear una orden de venta.
 * NULL = usa el valor general de la configuración de órdenes de venta de la organización.
 */
export class FiscalSalesOrderDefaults1799110000000 implements MigrationInterface {
  name = 'FiscalSalesOrderDefaults1799110000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('fiscal_configurations', 'so_default_selection_assembly'))) {
      await queryRunner.query(
        `ALTER TABLE fiscal_configurations ADD COLUMN so_default_selection_assembly TINYINT(1) NULL DEFAULT NULL`,
      );
    }
    if (!(await queryRunner.hasColumn('fiscal_configurations', 'so_default_for_shipping'))) {
      await queryRunner.query(
        `ALTER TABLE fiscal_configurations ADD COLUMN so_default_for_shipping TINYINT(1) NULL DEFAULT NULL`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE fiscal_configurations DROP COLUMN so_default_for_shipping`);
    await queryRunner.query(`ALTER TABLE fiscal_configurations DROP COLUMN so_default_selection_assembly`);
  }
}
