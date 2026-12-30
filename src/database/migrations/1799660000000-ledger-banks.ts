import { MigrationInterface, QueryRunner } from 'typeorm';

/** Movimientos del banco, comprobantes de cada póliza y facturas recibidas ligadas a su compra. */
export class LedgerBanks1799660000000 implements MigrationInterface {
  name = 'LedgerBanks1799660000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS gl_bank_movements (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        fiscal_configuration_id varchar(36) NOT NULL,
        bank_account_id varchar(36) NOT NULL,
        import_id varchar(36) NOT NULL,
        position int NOT NULL DEFAULT 0,
        date date NOT NULL,
        description varchar(300) NOT NULL DEFAULT '',
        reference varchar(80) NULL,
        amount decimal(16,2) NOT NULL,
        balance decimal(16,2) NULL,
        fingerprint char(64) NOT NULL,
        entry_id varchar(36) NULL,
        match_kind varchar(8) NULL,
        created_by varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_gl_bank_movement (bank_account_id, fingerprint),
        KEY idx_gl_bank_movement_date (bank_account_id, date),
        KEY idx_gl_bank_movement_entry (entry_id),
        KEY idx_gl_bank_movement_import (import_id)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS gl_entry_files (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        entry_id varchar(36) NOT NULL,
        source_type varchar(20) NULL,
        source_id varchar(36) NULL,
        file_name varchar(200) NOT NULL,
        s3_key varchar(500) NOT NULL,
        mime_type varchar(100) NOT NULL,
        file_size int NOT NULL DEFAULT 0,
        uploaded_by varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_gl_entry_file_entry (entry_id),
        KEY idx_gl_entry_file_source (source_type, source_id)
      ) ENGINE=InnoDB
    `);
    await this.addColumn(queryRunner, 'sat_received_invoices', 'purchase_order_id', 'varchar(36) NULL');
    await this.addColumn(queryRunner, 'sat_received_invoices', 'purchase_order_document_id', 'varchar(36) NULL');
    await this.addColumn(queryRunner, 'acc_bank_accounts', 'ledger_account_id', 'varchar(36) NULL');
    const table = await queryRunner.getTable('sat_received_invoices');
    if (!table?.indices.some((index) => index.name === 'idx_sat_received_purchase')) {
      await queryRunner.query('CREATE INDEX idx_sat_received_purchase ON sat_received_invoices (purchase_order_id)');
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX idx_sat_received_purchase ON sat_received_invoices');
    await queryRunner.query('ALTER TABLE sat_received_invoices DROP COLUMN purchase_order_id, DROP COLUMN purchase_order_document_id');
    await queryRunner.query('ALTER TABLE acc_bank_accounts DROP COLUMN ledger_account_id');
    await queryRunner.query('DROP TABLE IF EXISTS gl_entry_files');
    await queryRunner.query('DROP TABLE IF EXISTS gl_bank_movements');
  }

  private async addColumn(queryRunner: QueryRunner, table: string, column: string, definition: string): Promise<void> {
    if (await queryRunner.hasColumn(table, column)) return;
    await queryRunner.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}
