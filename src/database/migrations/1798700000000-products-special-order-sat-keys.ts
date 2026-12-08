import * as fs from 'fs';
import * as path from 'path';
import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Backlog Verdulería (2026-12-08):
 * - PRD-01: `products.is_special_order` — producto "Sobre pedido" (se maneja rara vez y se compra al pedirlo).
 * - PRD-02: `products.invoice_description` — descripción para la factura; vacía = nombre del producto.
 * - PRD-04: `sat_product_keys` — catálogo oficial c_ClaveProdServ del SAT (catCFDI_V_4_20261204.xls)
 *   para buscar y validar la clave SAT del producto. Datos en `seeds/data/sat-product-keys.json`.
 */
const BATCH = 1000;

export class ProductsSpecialOrderSatKeys1798700000000 implements MigrationInterface {
  name = 'ProductsSpecialOrderSatKeys1798700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('products', 'is_special_order'))) {
      await queryRunner.query(
        `ALTER TABLE products ADD COLUMN is_special_order TINYINT(1) NOT NULL DEFAULT 0 AFTER is_active`,
      );
    }
    if (!(await queryRunner.hasColumn('products', 'invoice_description'))) {
      await queryRunner.query(
        `ALTER TABLE products ADD COLUMN invoice_description VARCHAR(1000) NULL AFTER sat_clave`,
      );
    }

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS sat_product_keys (
        code VARCHAR(8) NOT NULL PRIMARY KEY,
        description VARCHAR(500) NOT NULL,
        similar_words TEXT NULL,
        valid_to DATE NULL,
        KEY IDX_sat_product_keys_description (description)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    const file = path.join(__dirname, '..', 'seeds', 'data', 'sat-product-keys.json');
    const data = JSON.parse(fs.readFileSync(file, 'utf8')) as {
      rows: Array<[string, string, string, string | null]>;
    };
    for (let i = 0; i < data.rows.length; i += BATCH) {
      const chunk = data.rows.slice(i, i + BATCH);
      await queryRunner.query(
        `INSERT INTO sat_product_keys (code, description, similar_words, valid_to) VALUES ${chunk
          .map(() => '(?, ?, ?, ?)')
          .join(', ')}
         ON DUPLICATE KEY UPDATE description = VALUES(description), similar_words = VALUES(similar_words), valid_to = VALUES(valid_to)`,
        chunk.flatMap(([code, description, similar, validTo]) => [
          code,
          description.slice(0, 500),
          similar || null,
          validTo,
        ]),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS sat_product_keys`);
    if (await queryRunner.hasColumn('products', 'invoice_description')) {
      await queryRunner.query(`ALTER TABLE products DROP COLUMN invoice_description`);
    }
    if (await queryRunner.hasColumn('products', 'is_special_order')) {
      await queryRunner.query(`ALTER TABLE products DROP COLUMN is_special_order`);
    }
  }
}
