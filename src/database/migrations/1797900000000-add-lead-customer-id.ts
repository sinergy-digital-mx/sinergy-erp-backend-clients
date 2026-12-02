import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Liga un lead con el cliente al que se convirtió.
 */
export class AddLeadCustomerId1797900000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const columns: Array<{ COLUMN_NAME: string }> = await queryRunner.query(`
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'leads'
        AND COLUMN_NAME = 'customer_id'
    `);
    if (columns.length > 0) return;

    await queryRunner.query(`
      ALTER TABLE \`leads\`
      ADD COLUMN \`customer_id\` int NULL
    `);
    await queryRunner.query(`
      CREATE INDEX \`IDX_leads_customer_id\` ON \`leads\` (\`customer_id\`)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX \`IDX_leads_customer_id\` ON \`leads\``);
    await queryRunner.query(`ALTER TABLE \`leads\` DROP COLUMN \`customer_id\``);
  }
}
