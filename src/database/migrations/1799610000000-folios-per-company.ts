import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Folios por razón social (apagado por defecto).
 * - folio_settings: la regla de cada organización.
 * - order_document_series.scope y order_documents.fiscal_configuration_id: RE, CN, CR y N por razón social.
 * - inv_s_waste_records.series y pos_credit_payments.series: MER y PC pueden repetir número entre razones sociales.
 */
export class FoliosPerCompany1799610000000 implements MigrationInterface {
  name = 'FoliosPerCompany1799610000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS folio_settings (
        tenant_id varchar(36) NOT NULL PRIMARY KEY,
        per_company tinyint(1) NOT NULL DEFAULT 0,
        updated_by varchar(36) NULL,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )`);
    if (!(await queryRunner.hasColumn('order_document_series', 'scope'))) {
      await queryRunner.query(
        `ALTER TABLE order_document_series ADD COLUMN scope varchar(36) NOT NULL DEFAULT '' AFTER kind,
           DROP PRIMARY KEY, ADD PRIMARY KEY (tenant_id, kind, scope)`,
      );
    }
    if (!(await queryRunner.hasColumn('order_documents', 'fiscal_configuration_id'))) {
      await queryRunner.query(`ALTER TABLE order_documents ADD COLUMN fiscal_configuration_id varchar(36) NULL AFTER tenant_id`);
    }
    for (const [table, index] of [
      ['inv_s_waste_records', 'uq_waste_number'],
      ['pos_credit_payments', 'UQ_pos_credit_payment_number'],
    ]) {
      if (await queryRunner.hasColumn(table, 'series')) continue;
      await queryRunner.query(
        `ALTER TABLE ${table} ADD COLUMN series varchar(8) NOT NULL DEFAULT '',
           DROP INDEX ${index}, ADD UNIQUE INDEX ${index} (tenant_id, series, number)`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const [table, index] of [
      ['inv_s_waste_records', 'uq_waste_number'],
      ['pos_credit_payments', 'UQ_pos_credit_payment_number'],
    ]) {
      await queryRunner.query(
        `ALTER TABLE ${table} DROP INDEX ${index}, ADD UNIQUE INDEX ${index} (tenant_id, number), DROP COLUMN series`,
      );
    }
    await queryRunner.query(`ALTER TABLE order_documents DROP COLUMN fiscal_configuration_id`);
    await queryRunner.query(`DELETE FROM order_document_series WHERE scope <> ''`);
    await queryRunner.query(`ALTER TABLE order_document_series DROP PRIMARY KEY, DROP COLUMN scope, ADD PRIMARY KEY (tenant_id, kind)`);
    await queryRunner.query(`DROP TABLE IF EXISTS folio_settings`);
  }
}
