import { BASE_CHART, DEFAULT_RULES, LEDGER_CONCEPTS, LedgerRuleKey, RULE_GROUPINGS } from '../general-ledger.constants';
import {
  advancePostings,
  buildLines,
  collectionPostings,
  planEntries,
  Posting,
  purchasePostings,
  salePostings,
  SourceDocument,
  splitBase,
  totals,
  vendorPaymentPostings,
} from './ledger-postings.util';

const rule = (key: LedgerRuleKey) => DEFAULT_RULES.find((item) => item.key === key)!;
const amount = (postings: Posting[], concept: string) => {
  const line = postings.find((posting) => posting.concept === concept);
  return line ? line.debit - line.credit : 0;
};
const expectBalanced = (postings: Posting[]) => {
  const sum = totals(postings);
  expect(sum.debit).toBe(sum.credit);
};

function document(id: string, data: Partial<SourceDocument>): SourceDocument {
  return {
    rule: 'purchases',
    source_type: 'purchase_order',
    source_id: id,
    date: '2026-08-31',
    folio: id,
    name: 'PROVEEDOR',
    party: { type: 'vendor', id: 'v1', name: 'PROVEEDOR' },
    billing_branch_id: null,
    total: 100,
    postings: purchasePostings({ total: 100, vat: 0, ieps: 0, rates: [], import_costs: 0, to_inventory: false }),
    ...data,
  };
}

describe('asientos', () => {
  it('venta con tasas mezcladas: separa la base y cuadra', () => {
    const postings = salePostings({
      total: 324,
      vat: 24,
      ieps: 0,
      rates: [
        { rate: 16, base: 100 },
        { rate: 8, base: 100 },
        { rate: 0, base: 100 },
      ],
    });
    expect(amount(postings, 'customers')).toBe(324);
    expect(amount(postings, 'sales_16')).toBe(-100);
    expect(amount(postings, 'sales_8')).toBe(-100);
    expect(amount(postings, 'sales_0')).toBe(-100);
    expectBalanced(postings);
  });

  it('el reparto por tasa siempre suma la base exacta', () => {
    const base = splitBase(100, [
      { rate: 16, base: 1 },
      { rate: 8, base: 1 },
      { rate: 0, base: 1 },
    ]);
    expect(Math.round((base['16'] + base['8'] + base['0']) * 100)).toBe(10000);
  });

  it('compra: IVA e IEPS por acreditar y el total al proveedor', () => {
    const postings = purchasePostings({
      total: 116,
      vat: 8,
      ieps: 8,
      rates: [{ rate: 8, base: 100 }],
      import_costs: 0,
      to_inventory: false,
    });
    expect(amount(postings, 'purchases_8')).toBe(100);
    expect(amount(postings, 'input_ieps_pending')).toBe(8);
    expect(amount(postings, 'vendors')).toBe(-116);
    expectBalanced(postings);
  });

  it('importación: los gastos van a acreedores y suben el inventario', () => {
    const postings = purchasePostings({
      total: 1000,
      vat: 0,
      ieps: 0,
      rates: [],
      import_costs: 150,
      to_inventory: true,
    });
    expect(amount(postings, 'inventory')).toBe(1150);
    expect(amount(postings, 'vendors')).toBe(-1000);
    expect(amount(postings, 'import_payables')).toBe(-150);
  });

  it('cobro parcial: pasa a cobrado solo la parte del impuesto que se cobró', () => {
    const postings = collectionPostings({
      amount: 54,
      methods: { cash: 0, transfer: 54, card: 0, check: 0 },
      order_total: 108,
      vat: 8,
      ieps: 0,
    });
    expect(amount(postings, 'bank_transfer')).toBe(54);
    expect(amount(postings, 'customers')).toBe(-54);
    expect(amount(postings, 'output_vat_pending')).toBe(4);
    expect(amount(postings, 'output_vat_collected')).toBe(-4);
    expectBalanced(postings);
  });

  it('un anticipo queda como pasivo y al aplicarlo se cancela', () => {
    const received = advancePostings(500, { cash: 500, transfer: 0, card: 0, check: 0 });
    const applied = collectionPostings({ amount: 500, methods: null, order_total: 500, vat: 0, ieps: 0 });
    expect(amount(received, 'customer_advances') + amount(applied, 'customer_advances')).toBe(0);
    expect(amount(applied, 'customers')).toBe(-500);
  });

  it('pago en dólares: la diferencia de tipo de cambio va a resultados', () => {
    const pay = (payment_rate: number) =>
      vendorPaymentPostings({
        amount: 100,
        purchase_rate: 18,
        payment_rate,
        method: 'transfer',
        order_total: 100,
        vat: 0,
        ieps: 0,
      });
    expect(amount(pay(19), 'exchange_loss')).toBe(100);
    expect(amount(pay(17), 'exchange_gain')).toBe(-100);
    expect(pay(18).some((line) => line.concept.startsWith('exchange'))).toBe(false);
    expectBalanced(pay(19));
  });

  it('manda los centavos sueltos a redondeo', () => {
    const postings = vendorPaymentPostings({
      amount: 10.01,
      purchase_rate: 18.333,
      payment_rate: 18.777,
      method: 'transfer',
      order_total: 10.01,
      vat: 0.74,
      ieps: 0,
    });
    expectBalanced(postings);
  });
});

// Las tres pólizas que mandó el cliente (CONTPAQi).
describe('agrupación', () => {
  it('Diario "PASIVO PAGO AL": una póliza por vencimiento con todas sus facturas', () => {
    const entries = planEntries(
      [
        document('A1', { due_date: '2026-09-25' }),
        document('A2', { due_date: '2026-09-25', party: { type: 'vendor', id: 'v2', name: 'OTRO' } }),
        document('A3', { due_date: '2026-10-02' }),
      ],
      rule('purchases'),
    );
    expect(entries.map((entry) => entry.documents.length)).toEqual([2, 1]);
    expect(entries[0].concept).toBe('PASIVO PAGO AL SEP 25 26');
    expect(buildLines(entries[0]).map((line) => line.reference)).toEqual(['A1', 'A1', 'A2', 'A2']);
  });

  it('Ingresos "COBRANZA DEL DIA": una por día', () => {
    const entries = planEntries(
      [
        document('C1', { date: '2026-08-25' }),
        document('C2', { date: '2026-08-25' }),
        document('C3', { date: '2026-08-26' }),
      ],
      rule('collections'),
    );
    expect(entries.map((entry) => entry.concept)).toEqual(['COBRANZA DEL AUG 25 26', 'COBRANZA DEL AUG 26 26']);
  });

  it('Egresos: un pago que cubre varias facturas es una sola póliza', () => {
    const entries = planEntries(
      [
        document('F1', { payment_key: 'v1|t|REF1', name: 'IMPORTADORA' }),
        document('F2', { payment_key: 'v1|t|REF1', name: 'IMPORTADORA' }),
        document('F3', { payment_key: 'v1|t|REF2', name: 'IMPORTADORA' }),
      ],
      rule('vendor_payments'),
    );
    expect(entries.map((entry) => entry.documents.length)).toEqual([2, 1]);
    expect(entries[0].concept).toBe('IMPORTADORA');
  });

  it('nunca mezcla dos meses, ni por semana', () => {
    const entries = planEntries(
      [document('S1', { date: '2026-09-30' }), document('S2', { date: '2026-10-01' })],
      { ...rule('sales'), grouping: 'week' },
    );
    expect(entries).toHaveLength(2);
  });

  it('en resumen suma por cuenta sin perder importe', () => {
    const [entry] = planEntries([document('R1', {}), document('R2', {})], { ...rule('purchases'), detail: 'summary' });
    const lines = buildLines(entry);
    expect(lines).toHaveLength(2);
    expect(totals(lines)).toEqual({ debit: 200, credit: 200 });
  });
});

describe('catálogo inicial', () => {
  it('cada concepto tiene una sola cuenta que recibe movimientos', () => {
    const used = BASE_CHART.flatMap((account) => account.concepts ?? []);
    expect([...used].sort()).toEqual([...LEDGER_CONCEPTS].sort());
    expect(BASE_CHART.filter((account) => account.concepts).every((account) => account.code.includes('-'))).toBe(true);
  });

  it('no repite códigos y toda cuenta de resultados tiene renglón', () => {
    expect(new Set(BASE_CHART.map((account) => account.code)).size).toBe(BASE_CHART.length);
    const results = BASE_CHART.filter((account) => ['income', 'cost', 'expense'].includes(account.type));
    expect(results.every((account) => account.section)).toBe(true);
  });

  it('la agrupación inicial de cada regla es una opción válida', () => {
    expect(DEFAULT_RULES.every((item) => RULE_GROUPINGS[item.key].includes(item.grouping))).toBe(true);
  });
});
