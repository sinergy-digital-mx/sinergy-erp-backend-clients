import { MigrationInterface, QueryRunner } from 'typeorm';

const SALES_ORDER_DELIVERY_STATUSES = ['Entregada', 'Entregada parcial', 'No entregada'];

/**
 * Portal del chofer + Retorno de unidad (LOG-01 / LOG-02):
 * - `shipping_stops`: pre-reporte del chofer (resultado, motivo, evidencia) y aprobación del operador.
 * - `shipping_stop_lines`: cantidades por línea (entregado / devuelto bueno / devuelto en mal estado).
 * - `shippings`: cierre del retorno (quién y cuándo).
 * - `inv_s_sales_orders.general_status`: agrega Entregada / Entregada parcial / No entregada
 *   sin tocar los valores que ya tenga el enum (se leen de information_schema).
 */
export class CreateShippingDeliveryReports1798830000001 implements MigrationInterface {
  name = 'CreateShippingDeliveryReports1798830000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('shipping_stops', 'delivery_status'))) {
      await queryRunner.query(`
        ALTER TABLE shipping_stops
          ADD COLUMN delivery_status varchar(20) NULL,
          ADD COLUMN delivery_reason varchar(30) NULL,
          ADD COLUMN delivery_notes text NULL,
          ADD COLUMN delivery_photo varchar(500) NULL,
          ADD COLUMN delivery_signature varchar(500) NULL,
          ADD COLUMN delivery_reported_at timestamp NULL,
          ADD COLUMN delivery_reported_by varchar(36) NULL,
          ADD COLUMN approved_status varchar(20) NULL,
          ADD COLUMN approval_notes text NULL,
          ADD COLUMN approved_at timestamp NULL,
          ADD COLUMN approved_by varchar(36) NULL,
          ADD KEY idx_shipping_stops_delivery (shipping_id, delivery_status, approved_status)
      `);
    }

    if (!(await queryRunner.getTable('shipping_stop_lines'))) {
      await queryRunner.query(`
        CREATE TABLE shipping_stop_lines (
          id char(36) NOT NULL,
          tenant_id varchar(36) NOT NULL,
          shipping_stop_id varchar(36) NOT NULL,
          sales_order_detail_id varchar(36) NOT NULL,
          product_id varchar(36) NULL,
          ordered_quantity decimal(12,3) NOT NULL DEFAULT 0,
          reported_delivered_quantity decimal(12,3) NULL,
          reported_returned_quantity decimal(12,3) NULL,
          delivered_quantity decimal(12,3) NULL,
          returned_good_quantity decimal(12,3) NULL,
          returned_damaged_quantity decimal(12,3) NULL,
          restocked_quantity decimal(12,3) NOT NULL DEFAULT 0,
          waste_status varchar(20) NULL,
          waste_reference_id varchar(36) NULL,
          created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          UNIQUE KEY uq_shipping_stop_lines_detail (shipping_stop_id, sales_order_detail_id),
          KEY idx_shipping_stop_lines_tenant (tenant_id),
          CONSTRAINT fk_shipping_stop_lines_stop FOREIGN KEY (shipping_stop_id)
            REFERENCES shipping_stops (id) ON DELETE CASCADE
        )
      `);
    }

    if (!(await queryRunner.hasColumn('shippings', 'returned_at'))) {
      await queryRunner.query(`
        ALTER TABLE shippings
          ADD COLUMN returned_at timestamp NULL,
          ADD COLUMN returned_by varchar(36) NULL,
          ADD COLUMN return_notes text NULL
      `);
    }

    await this.extendSalesOrderStatusEnum(queryRunner);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // El enum de la OV no se reduce: podría haber órdenes con esos valores.
    if (await queryRunner.hasColumn('shippings', 'returned_at')) {
      await queryRunner.query(`
        ALTER TABLE shippings
          DROP COLUMN returned_at,
          DROP COLUMN returned_by,
          DROP COLUMN return_notes
      `);
    }
    await queryRunner.query(`DROP TABLE IF EXISTS shipping_stop_lines`);
    if (await queryRunner.hasColumn('shipping_stops', 'delivery_status')) {
      await queryRunner.query(`
        ALTER TABLE shipping_stops
          DROP KEY idx_shipping_stops_delivery,
          DROP COLUMN delivery_status,
          DROP COLUMN delivery_reason,
          DROP COLUMN delivery_notes,
          DROP COLUMN delivery_photo,
          DROP COLUMN delivery_signature,
          DROP COLUMN delivery_reported_at,
          DROP COLUMN delivery_reported_by,
          DROP COLUMN approved_status,
          DROP COLUMN approval_notes,
          DROP COLUMN approved_at,
          DROP COLUMN approved_by
      `);
    }
  }

  /** Agrega los estatus de entrega al enum actual (conserva lo que otras migraciones hayan agregado). */
  private async extendSalesOrderStatusEnum(queryRunner: QueryRunner): Promise<void> {
    const rows: Array<{ column_type: string; column_default: string | null }> =
      await queryRunner.query(`
        SELECT COLUMN_TYPE AS column_type, COLUMN_DEFAULT AS column_default
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'inv_s_sales_orders'
          AND COLUMN_NAME = 'general_status'
      `);
    const columnType = rows[0]?.column_type ?? '';
    const match = /^enum\((.*)\)$/i.exec(columnType);
    if (!match) return;
    const current = [...match[1].matchAll(/'((?:[^']|'')*)'/g)].map((m) => m[1].replace(/''/g, "'"));
    const missing = SALES_ORDER_DELIVERY_STATUSES.filter((value) => !current.includes(value));
    if (!missing.length) return;
    const values = [...current, ...missing]
      .map((value) => `'${value.replace(/'/g, "''")}'`)
      .join(', ');
    const defaultValue = (rows[0]?.column_default || 'Creada').replace(/'/g, "''");
    await queryRunner.query(`
      ALTER TABLE inv_s_sales_orders
      MODIFY COLUMN general_status ENUM(${values}) NOT NULL DEFAULT '${defaultValue}'
    `);
  }
}
