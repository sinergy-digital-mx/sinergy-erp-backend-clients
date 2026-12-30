import { MigrationInterface, QueryRunner } from 'typeorm';

/** Cancelaciones con autorización: regla por organización (apagada) y solicitudes. No cambia datos. */
export class PosCancellationRequests1799640000000 implements MigrationInterface {
  name = 'PosCancellationRequests1799640000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('pos_settings', 'cancel_needs_approval'))) {
      await queryRunner.query(
        `ALTER TABLE pos_settings ADD COLUMN cancel_needs_approval tinyint(1) NOT NULL DEFAULT 0 AFTER weigh_enabled`,
      );
    }
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS pos_cancellation_requests (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        sales_order_id varchar(36) NULL,
        quotation_id varchar(36) NULL,
        billing_branch_id varchar(36) NULL,
        folio varchar(60) NULL,
        amount decimal(14,2) NOT NULL DEFAULT 0,
        reason varchar(500) NULL,
        status varchar(20) NOT NULL DEFAULT 'pending',
        requested_by varchar(36) NOT NULL,
        resolved_by varchar(36) NULL,
        resolved_at datetime NULL,
        resolution_note varchar(500) NULL,
        pos_daily_shift_id varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_pos_cancellation_pending (tenant_id, status, billing_branch_id),
        KEY idx_pos_cancellation_shift (pos_daily_shift_id)
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS pos_cancellation_requests');
    if (await queryRunner.hasColumn('pos_settings', 'cancel_needs_approval')) {
      await queryRunner.query('ALTER TABLE pos_settings DROP COLUMN cancel_needs_approval');
    }
  }
}
