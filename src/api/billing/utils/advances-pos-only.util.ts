import { BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';

export const ADVANCES_POS_ONLY_MESSAGE =
  'Esta razón social maneja los anticipos solo desde Punto de venta.';

/** La razón social pide anticipos solo desde Punto de venta (tinyint 1/0 o boolean). */
/** Cotización con anticipo en una razón social de anticipos solo en POS. */
export const ADVANCE_IN_POS_MESSAGE =
  'Esta cotización tiene anticipo. Genera la venta o cancélala desde Punto de venta.';

export function isAdvancesPosOnly(
  fiscal: { advances_pos_only?: boolean | number | null } | null | undefined,
): boolean {
  const value = fiscal?.advances_pos_only;
  return value === true || Number(value) === 1;
}

/**
 * Bloquea una acción de anticipo hecha fuera de Punto de venta (detalle de cotización u orden)
 * cuando la razón social del documento tiene «Anticipos solo desde Punto de venta».
 */
export async function assertAdvanceActionOutsidePos(
  dataSource: DataSource,
  source: 'quotation' | 'sales_order',
  documentId: string,
  tenantId: string,
): Promise<void> {
  const table = source === 'quotation' ? 'inv_s_quotations' : 'inv_s_sales_orders';
  const rows: Array<{ advances_pos_only: number | null }> = await dataSource.query(
    `SELECT fc.advances_pos_only
       FROM ${table} d
       JOIN fiscal_configurations fc ON fc.id = d.fiscal_configuration_id
      WHERE d.id = ? AND d.tenant_id = ?
      LIMIT 1`,
    [documentId, tenantId],
  );
  if (isAdvancesPosOnly(rows[0])) {
    throw new BadRequestException(ADVANCES_POS_ONLY_MESSAGE);
  }
}
