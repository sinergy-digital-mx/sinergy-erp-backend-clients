import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Por razón social: si las órdenes manuales (alta desde el administrador) pasan por caja.
 * Apagado = no salen en la pestaña de punto de venta de Contabilidad ni se ofrece «Enviar a caja».
 * Encendido por defecto para no cambiar a nadie.
 */
export class FiscalManualOrdersToCaja1799090000000 implements MigrationInterface {
  name = 'FiscalManualOrdersToCaja1799090000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('fiscal_configurations', 'manual_orders_to_caja'))) {
      await queryRunner.query(
        `ALTER TABLE fiscal_configurations ADD COLUMN manual_orders_to_caja TINYINT(1) NOT NULL DEFAULT 1`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE fiscal_configurations DROP COLUMN manual_orders_to_caja`);
  }
}
