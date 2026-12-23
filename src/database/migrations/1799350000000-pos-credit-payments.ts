import { MigrationInterface, QueryRunner } from 'typeorm';

const MADERIA_ZONA_NORTE_TENANT_ID = 'afff1757-dbcf-4715-a756-6b22bb2c59d5';
const CODE = 'pos_credit_payments';

const ABONO_COLUMNS: Array<[string, string]> = [
  ['credit_payment_id', 'varchar(36) NULL'],
  ['received_currency', "varchar(3) NOT NULL DEFAULT 'MXN'"],
  ['received_amount', 'decimal(12,2) NULL'],
  ['balance_after_mxn', 'decimal(12,2) NULL'],
  ['complement_invoice_id', 'varchar(36) NULL'],
];

/**
 * Submódulo Cobro de créditos (hijo de Punto de venta): un solo pago para varias órdenes a crédito.
 * Prendido solo en Maderia Zona Norte. `pos_credit_payments` es el cobro; cada orden abonada sigue
 * siendo un renglón de `pos_shift_abonos`, ligado con `credit_payment_id`.
 */
export class PosCreditPayments1799350000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS pos_credit_payments (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        number int NOT NULL,
        request_id varchar(36) NOT NULL,
        customer_id int NOT NULL,
        fiscal_configuration_id varchar(36) NOT NULL,
        billing_branch_id varchar(36) NOT NULL,
        pos_daily_shift_id varchar(36) NOT NULL,
        payment_method varchar(20) NOT NULL,
        currency varchar(3) NOT NULL DEFAULT 'MXN',
        amount decimal(12,2) NOT NULL,
        exchange_rate decimal(12,6) NULL,
        amount_mxn decimal(12,2) NOT NULL,
        reference_number varchar(120) NULL,
        complement_status varchar(20) NOT NULL DEFAULT 'none',
        complement_error varchar(500) NULL,
        created_by varchar(36) NOT NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY UQ_pos_credit_payment_number (tenant_id, number),
        UNIQUE KEY UQ_pos_credit_payment_request (tenant_id, request_id),
        KEY idx_pos_credit_payment_branch (billing_branch_id, created_at),
        CONSTRAINT fk_pos_credit_payment_tenant FOREIGN KEY (tenant_id) REFERENCES rbac_tenants (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);
    for (const [name, type] of ABONO_COLUMNS) {
      if (!(await queryRunner.hasColumn('pos_shift_abonos', name))) {
        await queryRunner.query(`ALTER TABLE pos_shift_abonos ADD COLUMN ${name} ${type}`);
      }
    }
    const abonos = await queryRunner.getTable('pos_shift_abonos');
    if (!abonos?.indices.some((index) => index.name === 'idx_pos_shift_abono_credit_payment')) {
      await queryRunner.query(
        'CREATE INDEX idx_pos_shift_abono_credit_payment ON pos_shift_abonos (credit_payment_id)',
      );
    }

    await queryRunner.query(
      `INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
       SELECT UUID(), 'Cobro de créditos', ?, parent.id,
              'Un solo pago en Caja para varias órdenes a crédito, con su complemento de pago', parent.category, 25, NOW()
       FROM modules parent
       WHERE parent.code = 'pos' AND NOT EXISTS (SELECT 1 FROM modules WHERE code = ?)`,
      [CODE, CODE],
    );
    await queryRunner.query(
      `INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
       SELECT UUID(), t.id, m.id, IF(t.id = ?, 1, 0), NOW()
       FROM rbac_tenants t
       JOIN modules m ON m.code = ?
       WHERE NOT EXISTS (SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id)`,
      [MADERIA_ZONA_NORTE_TENANT_ID, CODE],
    );
    await queryRunner.query(
      'UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1 WHERE tenant_id = ?',
      [MADERIA_ZONA_NORTE_TENANT_ID],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = ?',
      [CODE],
    );
    await queryRunner.query('DELETE FROM modules WHERE code = ?', [CODE]);
    await queryRunner.query('DROP INDEX idx_pos_shift_abono_credit_payment ON pos_shift_abonos');
    for (const [name] of ABONO_COLUMNS) {
      await queryRunner.query(`ALTER TABLE pos_shift_abonos DROP COLUMN ${name}`);
    }
    await queryRunner.query('DROP TABLE IF EXISTS pos_credit_payments');
  }
}
