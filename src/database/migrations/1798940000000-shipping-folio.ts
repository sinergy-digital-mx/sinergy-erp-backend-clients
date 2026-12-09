import { MigrationInterface, QueryRunner } from 'typeorm';
import { shippingDayKey, shippingFolio } from '../../api/shippings/utils/shipping-folio.util';

/**
 * Folio legible de viaje (NOV926-LUN-1): columna, índice único por organización
 * y renumeración de todos los viajes existentes por día de salida y hora de creación.
 */
export class ShippingFolio1798940000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE shippings ADD COLUMN folio VARCHAR(24) NULL AFTER tenant_id`);
    const rows: Array<{ id: string; tenant_id: string; day: string }> = await queryRunner.query(
      `SELECT id, tenant_id, DATE_FORMAT(shipping_date, '%Y-%m-%d') AS day
         FROM shippings
        ORDER BY tenant_id, shipping_date, created_at, id`,
    );
    const counters = new Map<string, number>();
    for (const row of rows) {
      const key = `${row.tenant_id}|${row.day}`;
      const next = (counters.get(key) ?? 0) + 1;
      counters.set(key, next);
      await queryRunner.query(`UPDATE shippings SET folio = ? WHERE id = ?`, [
        shippingFolio(shippingDayKey(row.day), next),
        row.id,
      ]);
    }
    await queryRunner.query(`CREATE UNIQUE INDEX uq_shippings_tenant_folio ON shippings (tenant_id, folio)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX uq_shippings_tenant_folio ON shippings`);
    await queryRunner.query(`ALTER TABLE shippings DROP COLUMN folio`);
  }
}
