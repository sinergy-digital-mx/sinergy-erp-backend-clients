import { MigrationInterface, QueryRunner } from 'typeorm';

const COLUMNS: Array<[string, string, string]> = [
  ['shipping_stops', 'delivery_started_at', 'timestamp NULL'],
  ['shipping_stops', 'delivery_receiver_name', 'varchar(120) NULL'],
  ['shipping_stop_lines', 'reported_reason', 'varchar(30) NULL'],
  ['shipping_stop_lines', 'reported_notes', 'varchar(300) NULL'],
  ['shippings', 'return_started_at', 'timestamp NULL'],
  ['shippings', 'return_started_by', 'varchar(36) NULL'],
];

/**
 * Proceso de entrega del chofer: inicio de la entrega, quién recibió, motivo por producto,
 * inicio del retorno de unidad y avisos cuando Logística cambia su viaje. Solo agrega; no toca datos.
 */
export class DriverDeliveryProcess1799370000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [table, name, type] of COLUMNS) {
      if (!(await queryRunner.hasColumn(table, name))) {
        await queryRunner.query(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`);
      }
    }
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS shipping_driver_notices (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        driver_id varchar(36) NOT NULL,
        shipping_id varchar(36) NULL,
        sales_order_id varchar(36) NULL,
        kind varchar(20) NOT NULL,
        message varchar(500) NOT NULL,
        created_by varchar(36) NULL,
        acknowledged_at timestamp NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_driver_notices_pending (tenant_id, driver_id, acknowledged_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS shipping_driver_notices');
    for (const [table, name] of COLUMNS) {
      await queryRunner.query(`ALTER TABLE ${table} DROP COLUMN ${name}`);
    }
  }
}
