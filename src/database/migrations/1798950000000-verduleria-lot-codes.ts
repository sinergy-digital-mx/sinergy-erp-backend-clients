import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Lotes demo de Verdulería con id largo (DEMO-17b9-…-1788294419680-e6ca) → nomenclatura estándar
 * `{razón}-{sucursal}-{almacén}-00001` (ej. VTI-TIJ-SECO-00001), igual que Maderia.
 * La sucursal TIJ-1 no tenía prefijo: se pone TIJ para que las recepciones nuevas sigan la misma serie.
 */
const TENANT_ID = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';
const BRANCH_ID = 'f58eba7b-2559-4543-aac7-844f425be938';

export class VerduleriaLotCodes1798950000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE billing_branches SET prefix = 'TIJ' WHERE id = ? AND (prefix IS NULL OR prefix = '')`,
      [BRANCH_ID],
    );
    const rows: Array<{ id: string; batch_number: string; series: string | null }> = await queryRunner.query(
      `SELECT b.id, b.batch_number,
              CONCAT(UPPER(f.prefix), '-', UPPER(bb.prefix), '-', UPPER(w.prefix)) AS series
         FROM inv_s_batches b
         JOIN warehouses w ON w.id = b.warehouse_id
         JOIN billing_branches bb ON bb.id = w.billing_branch_id
         JOIN fiscal_configurations f ON f.id = bb.fiscal_configuration_id
        WHERE b.tenant_id = ?
        ORDER BY b.created_at, b.id`,
      [TENANT_ID],
    );
    const pattern = /^[A-Z0-9]+-[A-Z0-9]+-[A-Z0-9]+-\d{5}$/;
    const next = new Map<string, number>();
    // Consecutivos ya usados por serie (lotes que ya siguen el formato).
    for (const row of rows) {
      if (!row.series || !pattern.test(row.batch_number) || !row.batch_number.startsWith(`${row.series}-`)) continue;
      const n = Number(row.batch_number.slice(-5));
      next.set(row.series, Math.max(next.get(row.series) ?? 0, n));
    }
    for (const row of rows) {
      if (!row.series || (pattern.test(row.batch_number) && row.batch_number.startsWith(`${row.series}-`))) continue;
      const n = (next.get(row.series) ?? 0) + 1;
      next.set(row.series, n);
      const code = `${row.series}-${String(n).padStart(5, '0')}`;
      await queryRunner.query(`UPDATE inv_s_batches SET batch_number = ? WHERE id = ?`, [code, row.id]);
    }
  }

  public async down(): Promise<void> {
    // Sin reversa: los códigos anteriores eran ids de demo.
  }
}
