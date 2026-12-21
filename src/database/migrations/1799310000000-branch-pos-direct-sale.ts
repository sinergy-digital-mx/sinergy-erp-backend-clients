import { MigrationInterface, QueryRunner } from 'typeorm';

/** La Góndola de la Venecia: Las Palmas vende directo; Otay usa Ventas y Caja. */
const GONDOLA_TENANT_ID = '172792a7-9d86-4b8c-9014-ad6b92b30359';
const GONDOLA_OTAY_BRANCH_ID = 'b402bc2b-fbf3-11f1-9d43-06e7ea787385';

/**
 * Venta directa por sucursal. La columna solo cuenta si el submódulo pos_direct_sale está prendido
 * para la organización; las demás organizaciones no cambian. Se crea en 1 (como hasta hoy) y se
 * apaga en Otay de La Góndola.
 */
export class BranchPosDirectSale1799310000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const [col] = await queryRunner.query(
      `SELECT 1 FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'billing_branches' AND COLUMN_NAME = 'pos_direct_sale'`,
    );
    if (!col) {
      await queryRunner.query(
        `ALTER TABLE billing_branches ADD COLUMN pos_direct_sale TINYINT NOT NULL DEFAULT 1 AFTER status`,
      );
    }
    await queryRunner.query(
      `UPDATE billing_branches b
       JOIN fiscal_configurations f ON f.id = b.fiscal_configuration_id
       SET b.pos_direct_sale = 0
       WHERE f.tenant_id = ? AND b.id = ?`,
      [GONDOLA_TENANT_ID, GONDOLA_OTAY_BRANCH_ID],
    );
    // La sesión trae las sucursales con su bandera: se refresca la de La Góndola.
    await queryRunner.query(
      `UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1 WHERE tenant_id = ?`,
      [GONDOLA_TENANT_ID],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE billing_branches DROP COLUMN pos_direct_sale`);
  }
}
