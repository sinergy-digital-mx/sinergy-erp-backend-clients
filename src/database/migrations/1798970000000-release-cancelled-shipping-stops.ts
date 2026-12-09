import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Viajes ya cancelados: se sueltan sus órdenes (se borran las paradas y sus líneas)
 * y en notas queda qué órdenes llevaba. Se omiten paradas con entrega reportada por el chofer.
 */
export class ReleaseCancelledShippingStops1798970000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const rows: Array<{ shipping_id: string; notes: string | null; folios: string | null }> =
      await queryRunner.query(
        `SELECT s.id AS shipping_id, s.notes,
                GROUP_CONCAT(COALESCE(so.folio, st.sales_order_id) ORDER BY st.stop_sequence SEPARATOR ', ') AS folios
           FROM shippings s
           JOIN shipping_stops st ON st.shipping_id = s.id
           LEFT JOIN inv_s_sales_orders so ON so.id = st.sales_order_id
          WHERE s.status = 'Cancelado'
            AND NOT EXISTS (
              SELECT 1 FROM shipping_stops r WHERE r.shipping_id = s.id AND r.delivery_status IS NOT NULL
            )
          GROUP BY s.id, s.notes`,
      );
    for (const row of rows) {
      const note = `Órdenes liberadas al cancelar: ${row.folios ?? ''}`;
      await queryRunner.query(`UPDATE shippings SET notes = ? WHERE id = ?`, [
        row.notes ? `${row.notes}\n${note}` : note,
        row.shipping_id,
      ]);
      await queryRunner.query(
        `DELETE FROM shipping_stop_lines WHERE shipping_stop_id IN (SELECT id FROM shipping_stops WHERE shipping_id = ?)`,
        [row.shipping_id],
      );
      await queryRunner.query(`DELETE FROM shipping_stops WHERE shipping_id = ?`, [row.shipping_id]);
    }
  }

  public async down(): Promise<void> {
    // Sin reversa: las órdenes ya pudieron asignarse a otro viaje.
  }
}
