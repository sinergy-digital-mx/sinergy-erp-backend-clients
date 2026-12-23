import {
  ShiftTicketDetail,
  buildDailyShiftTicketLines,
  buildPartialShiftTicketLines,
  shiftDifferenceLabel,
} from './shift-ticket.util';

const detail: ShiftTicketDetail = {
  shift_date: '2026-12-22',
  status: 'closed',
  created_at: '2026-12-22 16:00:00',
  closed_at: '2026-12-23 01:00:00',
  usd_exchange_rate: 18,
  terminal_user: { first_name: 'Ana', last_name: 'López' },
  billing_branch: { display_name: 'S1 — Tijuana' },
  opening_fund: { mxn: 1000, usd: 100 },
  cash_balance: {
    collected_mxn: 15000, collected_usd: 50, removed_mxn: 5000, removed_usd: 0,
    outflow_mxn: 200, outflow_usd: 0, mxn: 9800, usd: 50, total_in_mxn: 10700,
  },
  closing_summary: { delivered_mxn: 9790, delivered_usd: 51, delivered_in_mxn: 10708 },
  cash_drawer: {
    collected_transfer_mxn: 100, collected_card_mxn: 0, collected_check_mxn: 0, collected_check_usd: 0,
    collected_credit_mxn: 0, cash_difference_mxn: -10, cash_difference_usd: 1,
    expected_cash_mxn: 10800, expected_cash_usd: 150,
  },
  partial_shifts: [{
    partial_number: 1, created_at: '2026-12-22 20:00:00', total_mxn: 5000, total_usd: 0,
    usd_exchange_rate: 18, total_in_mxn: 5000, notes: 'Retiro',
    denominations: [{ currency: 'MXN', denomination: 500, bill_count: 10, amount: 5000 }],
  }],
  segments: [
    {
      partial_number: 1,
      entries: [
        { kind: 'sale', at: '2026-12-22 17:00:00', folio: 'OV-1', total_mxn: 5200, cash_mxn: 5200, cash_usd: 0, method_label: 'Efectivo' },
        { kind: 'sale', at: '2026-12-22 18:00:00', folio: 'OV-2', total_mxn: 1500, cash_mxn: 500, cash_usd: 0, method_label: 'Efectivo + Tarjeta' },
      ],
      outflows: [{ currency: 'MXN', amount: 200, reason_label: 'Gasto', comment: 'Gasolina' }],
    },
    {
      partial_number: null,
      entries: [{ kind: 'sale', at: '2026-12-22 23:00:00', folio: 'OV-3', total_mxn: 900, cash_mxn: 0, cash_usd: 0, method_label: 'Transferencia' }],
      outflows: [],
    },
  ],
  abonos: [],
  outflows: [{ currency: 'MXN', amount: 200, reason_label: 'Gasto', comment: 'Gasolina para entregar el pedido grande de la tarde en Rosarito' }],
  abonos_totals: { total_mxn: 0 },
};

const flat = (lines: string[]) => lines.join('\n').replace(/ +/g, ' ');

describe('ticket del corte de caja', () => {
  it('junta pesos y dólares en una sola diferencia', () => {
    expect(shiftDifferenceLabel(-10, 1, 18)).toBe('Sobra $8.00');
    expect(shiftDifferenceLabel(-1000, 0, 18)).toBe('Falta $1,000.00');
    expect(shiftDifferenceLabel(-18, 1, 18)).toBe('Cuadra');
  });

  it('sin tipo de cambio no esconde los dólares', () => {
    expect(shiftDifferenceLabel(0, -5, null)).toBe('Falta USD 5.00');
  });

  it('global: saldo sin fondo, entrega y diferencia', () => {
    const text = flat(buildDailyShiftTicketLines(detail));
    expect(text).toContain('= Saldo: $9,800.00 + USD 50.00');
    expect(text).toContain('Se entrega en pesos: $10,708.00');
    expect(text).toContain('DIFERENCIA: Sobra $8.00');
    expect(text).toContain('#1 12:00 pm $5,000.00');
  });

  it('avisa si el saldo cambió después del cierre', () => {
    expect(flat(buildDailyShiftTicketLines(detail))).not.toContain('Saldo al cerrar');
    const cash_drawer = { ...detail.cash_drawer, expected_cash_mxn: 11800 };
    expect(flat(buildDailyShiftTicketLines({ ...detail, cash_drawer }))).toContain('Saldo al cerrar: $10,800.00 + USD 50.00');
  });

  it('global abierto: sin entrega ni diferencia', () => {
    const text = flat(buildDailyShiftTicketLines({ ...detail, closing_summary: null, closed_at: null }));
    expect(text).toContain('ABIERTO');
    expect(text).not.toContain('DIFERENCIA');
  });

  it('parcial: solo lo retirado, la nota y las firmas', () => {
    const text = flat(buildPartialShiftTicketLines(detail, 1)!);
    expect(text).toContain('10 x $500.00 $5,000.00');
    expect(text).toContain('RETIRADO: $5,000.00');
    expect(text).toContain('Nota: Retiro');
    expect(text).toContain('Entrega');
    expect(text).toContain('Recibe');
    expect(text).not.toMatch(/OV-|VENTAS|TOTAL|SALIDAS|Gasolina/);
    expect(buildPartialShiftTicketLines(detail, 9)).toBeNull();
  });

  it('global: lista todas las ventas por parcial y su total cuadra', () => {
    const text = flat(buildDailyShiftTicketLines(detail));
    expect(text).toContain('Ventas cobradas: 3');
    expect(text).toContain('-- Parcial 1');
    expect(text).toContain('-- Despues del ultimo parcial');
    expect(text).toContain('OV-3 3:00 pm Transf. $900.00');
    expect(text).toContain('OV-2 10:00 am Efectivo+Tarjeta $1,500.00');
    expect(text).toContain('en efectivo $500.00');
    expect(text).toContain('TOTAL (3): $7,600.00');
    expect(text).toContain('En efectivo: $5,700.00');
  });

  it('un cobro como los del papel cabe en un renglón', () => {
    const at = '2026-12-22 17:14:00';
    const later = '2026-12-22 18:01:00';
    const base = { at, folio: 'OSV-001544', cash_usd: 0 };
    const entries = [
      { ...base, kind: 'sale', total_mxn: 24606.24, cash_mxn: 24606.24, method_label: 'Efectivo + USD' },
      { ...base, at: later, kind: 'advance', total_mxn: 3049.59, cash_mxn: 3049.59, method_label: 'Efectivo' },
      { ...base, at: later, kind: 'advance', total_mxn: 1644.02, cash_mxn: 0, method_label: 'Transferencia' },
    ];
    const lines = buildDailyShiftTicketLines({ ...detail, segments: [{ partial_number: null, entries, outflows: [] }] })
      .flatMap((line) => line.split('\n'));
    const rows = lines.filter((line) => line.includes('OSV-001544'));
    expect(rows).toHaveLength(3);
    expect(rows.every((line) => /\$[\d,]+\.\d{2}$/.test(line) && line.length === 42 + '!N!'.length)).toBe(true);
    const next = lines[lines.indexOf(rows[2]) + 1];
    expect(next).toBe('');
  });

  it('ningún renglón pasa de 42 caracteres', () => {
    const all = [...buildDailyShiftTicketLines(detail), ...buildPartialShiftTicketLines(detail, 1)!].join('\n').split('\n');
    expect(all.every((line) => line.replace(/^![A-Z]+!/, '').length <= 42)).toBe(true);
  });
});
