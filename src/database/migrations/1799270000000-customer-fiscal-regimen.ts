import { MigrationInterface, QueryRunner } from 'typeorm';

/** Régimen fiscal SAT capturado en el cliente; si es null el CFDI lo infiere del RFC. */
export class CustomerFiscalRegimen1799270000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const columns: unknown[] = await queryRunner.query(`SHOW COLUMNS FROM customers LIKE 'fiscal_regimen'`);
    if (!columns.length) {
      await queryRunner.query(`ALTER TABLE customers ADD COLUMN fiscal_regimen VARCHAR(3) NULL AFTER fiscal_person_type`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE customers DROP COLUMN fiscal_regimen`);
  }
}
