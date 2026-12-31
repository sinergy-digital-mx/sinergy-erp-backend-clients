import { computeReceivedTotals, computeRequestedLineBreakdown, computeStoredReceivedTotals } from './purchase-order-line-breakdown.util';

describe('computeReceivedTotals', () => {
  it('ODC-000086: cuadra con la factura aunque el IVA por unidad venga redondeado', () => {
    const line = { quantity: 500, unit_total: 2.62, iva_percentage: 16, iva_unit: 0.42 };
    expect(computeReceivedTotals([line])).toEqual({ subtotal: 1310, iva: 209.6, ieps: 0, total: 1519.6 });
    expect(
      computeStoredReceivedTotals([
        { received_original_quantity: 500, received_original_unit_total: 2.62, received_original_iva_percentage: 16, received_original_iva_unit: 0.42 },
      ]).total,
    ).toBe(1519.6);
  });

  it('sin porcentaje usa el impuesto por unidad', () => {
    expect(computeReceivedTotals([{ quantity: 10, unit_total: 100, iva_unit: 16 }]).iva).toBe(160);
  });
});

describe('computeRequestedLineBreakdown', () => {
  it('guarda subtotal sin IVA y total con IVA', () => {
    const b = computeRequestedLineBreakdown(3000, 2.22, 16, 0);
    expect(b.line_subtotal).toBe(6660);
    expect(b.line_iva).toBe(1065.6);
    expect(b.line_ieps).toBe(0);
    expect(b.line_total).toBe(7725.6);
  });

  it('IVA 0 deja total igual al subtotal', () => {
    const b = computeRequestedLineBreakdown(3000, 2.22, 0, 0);
    expect(b.line_subtotal).toBe(6660);
    expect(b.line_iva).toBe(0);
    expect(b.line_total).toBe(6660);
  });

  it('conserva 2.215 en el costo unitario y redondea el importe de línea a 2 decimales', () => {
    const b = computeRequestedLineBreakdown(1, 2.215, 16, 0);
    expect(b.line_subtotal).toBe(2.22);
    expect(b.line_iva).toBe(0.36);
    expect(b.line_total).toBe(2.58);
  });

  it('qty × 2.215 calcula el subtotal de línea con el costo milésimal', () => {
    const b = computeRequestedLineBreakdown(3000, 2.215, 16, 0);
    expect(b.line_subtotal).toBe(6645);
    expect(b.line_iva).toBe(1063.2);
    expect(b.line_total).toBe(7708.2);
  });
});
