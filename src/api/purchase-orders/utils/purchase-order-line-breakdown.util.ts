import { roundUnitAmount } from '../../../common/utils/unit-amount.util';

/** Redondeo a 2 decimales para montos de OC (líneas y header). */
export function roundPoMoney(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

/** Costo unitario: hasta 4 decimales (p. ej. 2.215). */
export function roundPoUnitCost(value: number): number {
  return roundUnitAmount(value);
}

export interface RequestedLineBreakdown {
  line_subtotal: number;
  line_iva: number;
  line_ieps: number;
  line_total: number;
  iva_unit: number;
  ieps_unit: number;
}

export interface ReceivedLineBreakdown {
  received_line_subtotal: number;
  received_line_iva: number;
  received_line_ieps: number;
  received_line_total: number;
}

/**
 * Desglose solicitado: unit_total es costo sin impuestos.
 * line_subtotal = qty × unit_total (sin IVA/IEPS).
 * line_total = subtotal + IVA + IEPS.
 */
export function computeRequestedLineBreakdown(
  quantity: number,
  unitTotal: number,
  ivaPercentage: number,
  iepsPercentage: number,
): RequestedLineBreakdown {
  const qty = Number(quantity) || 0;
  const unit = roundPoUnitCost(unitTotal);
  const ivaPct = Number(ivaPercentage) || 0;
  const iepsPct = Number(iepsPercentage) || 0;
  const line_subtotal = roundPoMoney(qty * unit);
  const line_iva = roundPoMoney((line_subtotal * ivaPct) / 100);
  const line_ieps = roundPoMoney((line_subtotal * iepsPct) / 100);
  const line_total = roundPoMoney(line_subtotal + line_iva + line_ieps);
  const iva_unit = qty > 0 ? roundPoMoney(line_iva / qty) : 0;
  const ieps_unit = qty > 0 ? roundPoMoney(line_ieps / qty) : 0;

  return { line_subtotal, line_iva, line_ieps, line_total, iva_unit, ieps_unit };
}

export interface ReceivedTotalsLine {
  quantity: number;
  unit_total: number;
  iva_percentage?: number | null;
  iva_unit?: number | null;
  ieps_percentage?: number | null;
  ieps_unit?: number | null;
}

/**
 * Totales recibidos de la orden: suma de los importes por línea, como en la factura.
 * El impuesto por unidad tiene 2 decimales y al multiplicarlo desvía el total
 * (0.42 × 500 = 210.00 en lugar de 209.60); solo se usa si la línea no trae porcentaje.
 */
export function computeReceivedTotals(lines: ReceivedTotalsLine[]): {
  subtotal: number;
  iva: number;
  ieps: number;
  total: number;
} {
  let subtotal = 0;
  let iva = 0;
  let ieps = 0;
  for (const line of lines) {
    const quantity = Number(line.quantity) || 0;
    if (quantity <= 0) continue;
    const ivaPercentage = Number(line.iva_percentage) || 0;
    const iepsPercentage = Number(line.ieps_percentage) || 0;
    const amounts = computeReceivedLineBreakdown(quantity, line.unit_total, ivaPercentage, iepsPercentage);
    subtotal += amounts.received_line_subtotal;
    iva += ivaPercentage ? amounts.received_line_iva : roundPoMoney(quantity * (Number(line.iva_unit) || 0));
    ieps += iepsPercentage ? amounts.received_line_ieps : roundPoMoney(quantity * (Number(line.ieps_unit) || 0));
  }
  return {
    subtotal: roundPoMoney(subtotal),
    iva: roundPoMoney(iva),
    ieps: roundPoMoney(ieps),
    total: roundPoMoney(subtotal + iva + ieps),
  };
}

/** Lo mismo, desde las líneas ya guardadas. */
export function computeStoredReceivedTotals(
  lines: Array<{
    received_original_quantity?: number | null;
    received_original_unit_total?: number | null;
    received_original_iva_percentage?: number | null;
    received_original_iva_unit?: number | null;
    received_original_ieps_percentage?: number | null;
    received_original_ieps_unit?: number | null;
  }>,
): ReturnType<typeof computeReceivedTotals> {
  return computeReceivedTotals(
    lines.map((line) => ({
      quantity: Number(line.received_original_quantity) || 0,
      unit_total: Number(line.received_original_unit_total) || 0,
      iva_percentage: line.received_original_iva_percentage,
      iva_unit: line.received_original_iva_unit,
      ieps_percentage: line.received_original_ieps_percentage,
      ieps_unit: line.received_original_ieps_unit,
    })),
  );
}

export function computeReceivedLineBreakdown(
  quantity: number,
  unitTotal: number,
  ivaPercentage: number,
  iepsPercentage: number,
): ReceivedLineBreakdown {
  const requested = computeRequestedLineBreakdown(
    quantity,
    unitTotal,
    ivaPercentage,
    iepsPercentage,
  );
  return {
    received_line_subtotal: requested.line_subtotal,
    received_line_iva: requested.line_iva,
    received_line_ieps: requested.line_ieps,
    received_line_total: requested.line_total,
  };
}
