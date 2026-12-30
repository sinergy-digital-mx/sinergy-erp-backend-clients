import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Envío de listas sin depender de una versión, formato por lista (y por cliente) y borradores con solo sus productos.
 * No cambia datos: las tablas de versiones conservan lo que tengan.
 */
export class PriceListFilesPerList1799620000000 implements MigrationInterface {
  name = 'PriceListFilesPerList1799620000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE price_list_version_sends MODIFY version_id varchar(36) NULL`);
    if (!(await this.hasIndex(queryRunner))) {
      await queryRunner.query(
        `ALTER TABLE price_list_version_sends
         ADD KEY price_list_version_send_list_index (tenant_id, price_list_id, sent_at)`,
      );
    }
    if (!(await queryRunner.hasColumn('price_list_version_costs', 'is_reference'))) {
      await queryRunner.query(
        `ALTER TABLE price_list_version_costs ADD COLUMN is_reference tinyint(1) NOT NULL DEFAULT 0`,
      );
    }
    // customer_id vacío = formato general de la lista.
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS price_list_formats (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        price_list_id varchar(36) NOT NULL,
        customer_id varchar(36) NOT NULL DEFAULT '',
        layout json NOT NULL,
        instructions text NULL,
        sample_key varchar(500) NULL,
        sample_name varchar(255) NULL,
        sample_mime varchar(120) NULL,
        updated_by varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY price_list_format_unique (tenant_id, price_list_id, customer_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS price_list_formats`);
    if (await queryRunner.hasColumn('price_list_version_costs', 'is_reference')) {
      await queryRunner.query(`DELETE FROM price_list_version_costs WHERE is_reference = 1`);
      await queryRunner.query(`ALTER TABLE price_list_version_costs DROP COLUMN is_reference`);
    }
    if (await this.hasIndex(queryRunner)) {
      await queryRunner.query(`ALTER TABLE price_list_version_sends DROP KEY price_list_version_send_list_index`);
    }
    await queryRunner.query(`DELETE FROM price_list_version_sends WHERE version_id IS NULL`);
    await queryRunner.query(`ALTER TABLE price_list_version_sends MODIFY version_id varchar(36) NOT NULL`);
  }

  private async hasIndex(queryRunner: QueryRunner): Promise<boolean> {
    const rows = await queryRunner.query(
      `SHOW INDEX FROM price_list_version_sends WHERE Key_name = 'price_list_version_send_list_index'`,
    );
    return rows.length > 0;
  }
}
