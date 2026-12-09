import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Backlog Verdulería (2026-12-08) · PRE-03:
 * `products.target_margin_percent` — margen objetivo por producto (pestaña "Análisis" del catálogo).
 * Precio recomendado = costo promedio × (1 + margen / 100), igual que las listas con margen.
 */
export class AddProductTargetMargin1798800000051 implements MigrationInterface {
  name = 'AddProductTargetMargin1798800000051';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('products', 'target_margin_percent'))) {
      await queryRunner.query(
        `ALTER TABLE products ADD COLUMN target_margin_percent DECIMAL(6,2) NULL AFTER measure_options`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasColumn('products', 'target_margin_percent')) {
      await queryRunner.query(`ALTER TABLE products DROP COLUMN target_margin_percent`);
    }
  }
}
