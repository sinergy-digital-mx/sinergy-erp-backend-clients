import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Razón social predeterminada por organización (una sola). Inventario la preselecciona
 * cuando el empleado no tiene sucursales asignadas de otra razón social.
 * Verdulería: LA VERDULERIA DE TIJUANA como predeterminada.
 */
export class FiscalConfigurationDefault1798960000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE fiscal_configurations ADD COLUMN is_default TINYINT(1) NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `UPDATE fiscal_configurations SET is_default = 1 WHERE id = '008ca9b9-cd03-44f8-97fc-2830b8f5ec04'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE fiscal_configurations DROP COLUMN is_default`);
  }
}
