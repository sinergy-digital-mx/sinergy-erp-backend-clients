import { MigrationInterface, QueryRunner } from 'typeorm';

const COLUMNS: Array<[string, string, string]> = [
  ['inv_s_sales_orders', 'created_with_ai', 'tinyint(1) NOT NULL DEFAULT 0'],
  ['customers', 'uses_remissions', 'tinyint(1) NOT NULL DEFAULT 0'],
  ['customers', 'order_confirmation', 'json NULL'],
];
const OPTIONS = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci';

/**
 * Órdenes con IA, remisiones y destino de confirmación del cliente, notas de CRM sin cliente,
 * colores por usuario, productos de interés y facturas de varias órdenes. No toca datos.
 */
export class VerduleriaOrderTools1799400000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [table, name, type] of COLUMNS) {
      if (!(await queryRunner.hasColumn(table, name))) {
        await queryRunner.query(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`);
      }
    }
    await queryRunner.query(`ALTER TABLE customer_activities MODIFY customer_id int NULL`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS user_view_settings (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        user_id varchar(36) NOT NULL,
        view_key varchar(60) NOT NULL,
        settings json NOT NULL,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_user_view_settings (tenant_id, user_id, view_key),
        CONSTRAINT fk_user_view_settings_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      ) ${OPTIONS}
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS customer_products (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        customer_id int NOT NULL,
        product_id varchar(36) NOT NULL,
        created_by varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_customer_product (customer_id, product_id),
        KEY idx_customer_products_tenant (tenant_id, customer_id),
        CONSTRAINT fk_customer_products_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE
      ) ${OPTIONS}
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS electronic_invoice_orders (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        electronic_invoice_id varchar(36) NOT NULL,
        sales_order_id varchar(36) NOT NULL,
        amount decimal(14,2) NOT NULL DEFAULT 0,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_electronic_invoice_order (electronic_invoice_id, sales_order_id),
        KEY idx_electronic_invoice_order_sales (tenant_id, sales_order_id),
        CONSTRAINT fk_electronic_invoice_order_invoice FOREIGN KEY (electronic_invoice_id) REFERENCES electronic_invoices (id) ON DELETE CASCADE
      ) ${OPTIONS}
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS electronic_invoice_orders');
    await queryRunner.query('DROP TABLE IF EXISTS customer_products');
    await queryRunner.query('DROP TABLE IF EXISTS user_view_settings');
    for (const [table, name] of COLUMNS) {
      if (await queryRunner.hasColumn(table, name)) {
        await queryRunner.query(`ALTER TABLE ${table} DROP COLUMN ${name}`);
      }
    }
    // customer_activities.customer_id se queda opcional: puede haber notas sin cliente.
  }
}
