import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Nombre de la persona en anticipos a público en general (XAXX010101000):
 * el CFDI del anticipo lleva ese nombre en lugar de «PUBLICO EN GENERAL».
 */
export class QuotationWalkInName1799260000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const columns: unknown[] = await queryRunner.query(`SHOW COLUMNS FROM inv_s_quotations LIKE 'walk_in_name'`);
    if (!columns.length) {
      await queryRunner.query(`ALTER TABLE inv_s_quotations ADD COLUMN walk_in_name VARCHAR(150) NULL`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE inv_s_quotations DROP COLUMN walk_in_name`);
  }
}
