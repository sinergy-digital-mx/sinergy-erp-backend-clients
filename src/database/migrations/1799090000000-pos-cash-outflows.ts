import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Caja: salidas de dinero (Gasto / Vale con comentario) y tipo de cambio guardado en cada corte parcial
 * (total del parcial en pesos = pesos + dólares × tipo de cambio).
 */
export class PosCashOutflows1799090000000 implements MigrationInterface {
  name = 'PosCashOutflows1799090000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasTable('pos_cash_outflows'))) {
      await queryRunner.query(`
        CREATE TABLE pos_cash_outflows (
          id VARCHAR(36) NOT NULL PRIMARY KEY,
          tenant_id VARCHAR(36) NOT NULL,
          pos_daily_shift_id VARCHAR(36) NOT NULL,
          currency VARCHAR(3) NOT NULL DEFAULT 'MXN',
          amount DECIMAL(12,2) NOT NULL,
          reason VARCHAR(20) NOT NULL,
          comment TEXT NULL,
          created_by VARCHAR(36) NOT NULL,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_pos_cash_outflow_shift (pos_daily_shift_id),
          INDEX idx_pos_cash_outflow_tenant (tenant_id, created_at)
        )
      `);
    }
    if (!(await queryRunner.hasColumn('pos_partial_shifts', 'usd_exchange_rate'))) {
      await queryRunner.query(
        `ALTER TABLE pos_partial_shifts ADD COLUMN usd_exchange_rate DECIMAL(12,4) NULL`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE pos_partial_shifts DROP COLUMN usd_exchange_rate`);
    await queryRunner.query(`DROP TABLE pos_cash_outflows`);
  }
}
