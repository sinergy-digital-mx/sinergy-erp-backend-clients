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
    expect(text).toContain('= Saldo: $9,800.00');
    expect(text).toContain('= Saldo: USD 50.00');
    expect(text).toContain('SALDO GLOBAL (TC 18): $10,700.00');
    expect(text).toContain('TOTAL PESOS: $9,790.00');
    expect(text).toContain('TOTAL DOLARES: USD 51.00');
    expect(text).toContain('TOTAL GLOBAL (TC 18): $10,708.00');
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
    expect(text).toContain('TOTAL PESOS: $5,000.00');
    expect(text).toContain('TOTAL GLOBAL (TC 18): $5,000.00');
    expect(text).toContain('Nota: Retiro');
    expect(text).toContain('Entrega');
    expect(text).toContain('Recibe');
    expect(text).not.toMatch(/OV-|VENTAS|SALIDAS|Gasolina/);
    expect(buildPartialShiftTicketLines(detail, 9)).toBeNull();
  });

  it('global: lista todas las ventas por parcial y su total cuadra', () => {
    const text = flat(buildDailyShiftTicketLines(detail));
    expect(text).toContain('Ventas cobradas (3): $7,600.00');
    expect(text).toContain('-- Parcial 1');
    expect(text).toContain('-- Despues del ultimo parcial');
    expect(text).toContain('OV-3 3:00 pm Transf. $900.00');
    expect(text).toContain('OV-2 10:00 am Efectivo+Tarjeta $1,500.00');
    expect(text).toContain('en efectivo $500.00');
    expect(text).toContain('TOTAL (3): $7,600.00');
    expect(text).toContain('En efectivo: $5,700.00');
  });

  it('parcial con dólares: cada moneda con su total y el global al final', () => {
    const partial = {
      ...detail.partial_shifts[0], total_mxn: 17090, total_usd: 73, usd_exchange_rate: 19.1, total_in_mxn: 18484.3,
      denominations: [
        { currency: 'USD', denomination: 20, bill_count: 3, amount: 60 },
        { currency: 'USD', denomination: 1, bill_count: 13, amount: 13 },
        { currency: 'MXN', denomination: 90, bill_count: 1, amount: 90 },
        { currency: 'MXN', denomination: 1000, bill_count: 17, amount: 17000 },
      ],
    };
    const text = flat(buildPartialShiftTicketLines({ ...detail, partial_shifts: [partial] }, 1)!);
    expect(text).toMatch(/PESOS[\s\S]*17 x \$1,000\.00[\s\S]*1 x \$90[\s\S]*TOTAL PESOS: \$17,090\.00[\s\S]*3 x USD 20[\s\S]*TOTAL DOLARES: USD 73\.00[\s\S]*TOTAL GLOBAL \(TC 19\.1\): \$18,484\.30/);
    expect(text).not.toContain(' + USD');
  });

  it('global: los billetes salen solo si suman lo que se entrega', () => {
    const drawer = (amount: number) => ({
      ...detail.cash_drawer,
      closing_denominations: [{ currency: 'MXN', denomination: 10, bill_count: amount / 10, amount }],
    });
    expect(flat(buildDailyShiftTicketLines({ ...detail, cash_drawer: drawer(9790) }))).toContain('979 x $10.00');
    expect(flat(buildDailyShiftTicketLines({ ...detail, cash_drawer: drawer(10790) }))).not.toContain('1079 x');
  });

  it('global: el anticipo suma en lo cobrado y el crédito no', () => {
    const base = { at: '2026-12-22 17:14:00', cash_mxn: 0, cash_usd: 0, method_label: 'Transferencia' };
    const entries = [
      { ...base, kind: 'sale', folio: 'OV-9', total_mxn: 1000 },
      { ...base, kind: 'advance', folio: 'COT-1', total_mxn: 500 },
    ];
    const cash_drawer = { ...detail.cash_drawer, collected_credit_mxn: 200 };
    const text = flat(buildDailyShiftTicketLines({ ...detail, cash_drawer, segments: [{ partial_number: null, entries, outflows: [] }] }));
    expect(text).toContain('Ventas cobradas (1): $1,000.00');
    expect(text).toContain('Anticipos (1): $500.00');
    expect(text).toContain('- Vendido a credito: $200.00');
    expect(text).toContain('TOTAL COBRADO: $1,300.00');
  });

  it('global: lista las cancelaciones con quien autorizó', () => {
    const cancellations = [{ at: '2026-12-22 17:14:00', folio: 'OV-7', amount_mxn: 300, resolved_by_name: 'Eva Ruiz' }];
    const text = flat(buildDailyShiftTicketLines({ ...detail, cancellations }));
    expect(text).toContain('OV-7 9:14 am $300.00');
    expect(text).toContain('Autorizo: Eva Ruiz');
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
