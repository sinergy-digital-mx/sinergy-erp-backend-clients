import { MigrationInterface, QueryRunner } from 'typeorm';

const COLUMNS: Array<[string, string, string]> = [
  ['shipping_stops', 'redelivery_id', 'varchar(36) NULL'],
  ['shipping_stops', 'redelivery_number', 'int NULL'],
  ['shipping_stop_lines', 'pending_action', 'varchar(12) NULL'],
  ['shipping_stop_lines', 'approved_reason', 'varchar(30) NULL'],
  ['shipping_stop_lines', 'approved_notes', 'varchar(300) NULL'],
  ['inv_s_sales_order_batch_allocations', 'delivered_at', 'timestamp NULL'],
];
const OPTIONS = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci';

/**
 * Reposiciones (OSV-000126-R1): otra entrega de la misma orden con lo que faltó, y lo que el
 * cliente ya no quiso. Solo agrega tablas y columnas; no toca datos.
 */
export class SalesOrderRedeliveries1799380000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [table, name, type] of COLUMNS) {
      if (!(await queryRunner.hasColumn(table, name))) {
        await queryRunner.query(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`);
      }
    }
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS sales_order_redeliveries (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        sales_order_id varchar(36) NOT NULL,
        number int NOT NULL,
        status varchar(12) NOT NULL DEFAULT 'open',
        source_shipping_stop_id varchar(36) NULL,
        created_by varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        closed_at timestamp NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_redelivery_order_number (sales_order_id, number),
        KEY idx_redelivery_tenant_status (tenant_id, status)
      ) ${OPTIONS}
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS sales_order_redelivery_lines (
        id varchar(36) NOT NULL,
        redelivery_id varchar(36) NOT NULL,
        sales_order_detail_id varchar(36) NOT NULL,
        quantity decimal(12,3) NOT NULL,
        quantity_base decimal(12,3) NOT NULL,
        missing_quantity decimal(12,3) NOT NULL DEFAULT 0,
        missing_quantity_base decimal(12,3) NOT NULL DEFAULT 0,
        reason varchar(30) NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_redelivery_line (redelivery_id, sales_order_detail_id),
        KEY idx_redelivery_line_detail (sales_order_detail_id)
      ) ${OPTIONS}
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS sales_order_delivery_drops (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        sales_order_id varchar(36) NOT NULL,
        sales_order_detail_id varchar(36) NOT NULL,
        quantity decimal(12,3) NOT NULL,
        quantity_base decimal(12,3) NOT NULL,
        amount decimal(14,2) NOT NULL DEFAULT 0,
        source varchar(24) NOT NULL,
        source_id varchar(36) NULL,
        status varchar(12) NOT NULL DEFAULT 'applied',
        reason varchar(30) NULL,
        created_by varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        applied_at timestamp NULL,
        PRIMARY KEY (id),
        KEY idx_delivery_drop_order (tenant_id, sales_order_id)
      ) ${OPTIONS}
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['sales_order_delivery_drops', 'sales_order_redelivery_lines', 'sales_order_redeliveries']) {
      await queryRunner.query(`DROP TABLE IF EXISTS ${table}`);
    }
    for (const [table, name] of COLUMNS) {
      await queryRunner.query(`ALTER TABLE ${table} DROP COLUMN ${name}`);
    }
  }
}
