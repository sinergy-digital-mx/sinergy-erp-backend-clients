import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Listas de precio con número consecutivo por organización (L1, L2…).
 * Se numeran en el orden en que se crearon.
 */
export class NumberPriceLists1798500000000 implements MigrationInterface {
  name = 'NumberPriceLists1798500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE product_price_lists pl
      JOIN (
        SELECT id,
               ROW_NUMBER() OVER (
                 PARTITION BY tenant_id
                 ORDER BY created_at, name
               ) AS position
        FROM product_price_lists
      ) ordered ON ordered.id = pl.id
      SET pl.list_number = ordered.position
    `);
  }

  public async down(): Promise<void> {
    // Los números anteriores eran libres; no se pueden reconstruir.
  }
}
