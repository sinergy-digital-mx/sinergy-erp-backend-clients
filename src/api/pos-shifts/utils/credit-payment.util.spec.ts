import { resolvePaidInInvoice } from '../../sales-orders/utils/payment-complement-amounts.util';
import {
  CreditPaymentTicket,
  appliedAtTodayRate,
  appliedMxn,
  buildCreditPaymentTicketLines,
  creditDueDate,
  creditPaymentFolio,
  creditSummary,
  orderPaymentRate,
  pendingInUsd,
  pendingToday,
  usdDebtRate,
} from './credit-payment.util';

describe('importes del cobro de créditos', () => {
  it('en pesos aplica lo recibido y rechaza lo que pasa del saldo', () => {
    expect(appliedMxn(500, 'MXN', 1000, null)).toBe(500);
    expect(appliedMxn(1000, 'MXN', 1000, null)).toBe(1000);
    expect(appliedMxn(1000.01, 'MXN', 1000, null)).toBeNull();
  });

  it('en dólares liquida sin dejar centavos', () => {
    expect(pendingInUsd(6048, 17.9)).toBe(337.88);
    expect(appliedMxn(337.88, 'USD', 6048, 17.9)).toBe(6048);
    expect(appliedMxn(100, 'USD', 6048, 17.9)).toBe(1790);
    expect(appliedMxn(337.89, 'USD', 6048, 17.9)).toBeNull();
    expect(appliedMxn(1, 'USD', 6048, null)).toBeNull();
  });

  it('la orden en dólares usa su tipo de cambio; la de pesos, el del día', () => {
    expect(orderPaymentRate({ currency: 'USD', exchange_rate: '17.900000' }, 19.1)).toBe(17.9);
    expect(orderPaymentRate({ currency: 'MXN', exchange_rate: 17.9 }, 19.1)).toBe(19.1);
  });
});

describe('factura en dólares pagada en pesos', () => {
  const rates = { invoice: 17.9, today: 19.1 };
  it('se debe al tipo de cambio del día', () => {
    expect(pendingToday(6048, rates)).toBe(6453.45);
    // Con el mismo tipo de cambio no cambia ni un centavo.
    expect(pendingToday(957.12, { invoice: 19.1, today: 19.1 })).toBe(957.12);
  });
  it('lo recibido baja los dólares que compra ese día', () => {
    // 1,910 pesos a 19.10 = 100 dólares; en la orden son 100 × 17.90.
    expect(appliedAtTodayRate(1910, 6048, rates)).toBe(1790);
    expect(appliedAtTodayRate(6453.45, 6048, rates)).toBe(6048);
    expect(appliedAtTodayRate(6453.46, 6048, rates)).toBeNull();
    expect(
      resolvePaidInInvoice({
        amount: 1910, amountMxn: 1790, paymentCurrency: 'MXN', invoiceCurrency: 'USD',
        invoiceExchangeRate: 17.9, invoiceBalance: 337.88, settles: false,
      }),
    ).toBe(100);
  });
});

describe('usdDebtRate', () => {
  const invoice = {
    tipo_comprobante: 'I', invoice_role: 'standard', stamp_status: 'stamped', sat_status: 'Vigente',
    currency: 'USD', rate_attribute: 'TipoCambio="17.900000"',
  };
  const order = { currency: 'USD', exchange_rate: '18.500000' };
  it('manda la factura vigente; sin factura, la orden', () => {
    expect(usdDebtRate([invoice], order)).toBe(17.9);
    expect(usdDebtRate([], order)).toBe(18.5);
    expect(usdDebtRate([{ ...invoice, invoice_role: 'advance' }], order)).toBe(18.5);
  });
  it('en pesos no hay deuda en dólares', () => {
    expect(usdDebtRate([], { currency: 'MXN', exchange_rate: null })).toBeNull();
    expect(usdDebtRate([{ ...invoice, currency: 'MXN', rate_attribute: null }], order)).toBeNull();
  });
});

describe('resolvePaidInInvoice', () => {
  const usd = { invoiceCurrency: 'USD' as const, invoiceExchangeRate: 19.1, invoiceBalance: 1.36 };
  it('liquida la factura en dólares aunque el redondeo no sea exacto', () => {
    expect(resolvePaidInInvoice({ ...usd, amount: 26.04, amountMxn: 26.04, paymentCurrency: 'MXN', settles: true })).toBe(1.36);
  });
  it('abono parcial: pesos entre el tipo de cambio de la factura', () => {
    expect(resolvePaidInInvoice({ ...usd, amount: 10, amountMxn: 10, paymentCurrency: 'MXN', settles: false })).toBe(0.52);
  });
  it('nunca pasa del saldo de la factura', () => {
    expect(
      resolvePaidInInvoice({
        amount: 900, amountMxn: 900, paymentCurrency: 'MXN', invoiceCurrency: 'MXN',
        invoiceExchangeRate: null, invoiceBalance: 800, settles: true,
      }),
    ).toBe(800);
  });
});

describe('recibo del cobro', () => {
  const ticket: CreditPaymentTicket = {
    folio: creditPaymentFolio(7), created_at: '2026-12-23 01:30:00', customer_name: 'Constructora Ñ', cashier_name: 'Ana',
    branch_name: 'S1 Tijuana', method_label: 'Transferencia', reference: 'SPEI-1', currency: 'MXN', amount: 1500,
    exchange_rate: null, amount_mxn: 1500,
    lines: [
      { folio: 'OSV-1', invoice: 'MZN OSV-1', amount_mxn: 1000, balance_mxn: 0 },
      { folio: 'OSV-2', invoice: null, amount_mxn: 500, balance_mxn: 250 },
    ],
    customer_balance_mxn: 250, complements: [{ folio: 'CP PC-000007', uuid: 'ABC' }], complement_pending: false,
  };
  it('lista cada folio con abono y lo que queda', () => {
    const text = buildCreditPaymentTicketLines(ticket).join('\n');
    expect(text).toContain('PC-000007');
    expect(text).toContain('22 dic 2026 5:30 pm');
    expect(text).toMatch(/OSV-1 {1,2}Factura MZN OSV-1/);
    expect(text).toContain('Liquidada');
    expect(text).toContain('$250.00');
    expect(text).toMatch(/TOTAL PAGADO: +\$1,500\.00/);
    expect(text).toContain('CP PC-000007');
    for (const line of text.split('\n')) expect(line.replace(/^!\w+!/, '').length).toBeLessThanOrEqual(42);
  });
  it('en dólares dice lo recibido y lo aplicado en pesos', () => {
    const text = buildCreditPaymentTicketLines({ ...ticket, currency: 'USD', amount: 80, exchange_rate: 19.1 }).join('\n');
    expect(text).toContain('USD 80.00');
    expect(text).toContain('Aplicado en pesos:');
  });
  it('en pesos a una factura en dólares dice el tipo de cambio y lo que queda en dólares', () => {
    const lines = [{ folio: 'OSV-3', invoice: 'MZN OSV-3', amount_mxn: 1910, balance_mxn: 4258, balance_usd: 237.88 }];
    const text = buildCreditPaymentTicketLines({ ...ticket, amount: 1910, amount_mxn: 1910, exchange_rate: 19.1, lines }).join('\n');
    expect(text).toMatch(/Tipo de cambio del dia: +19\.1/);
    expect(text).toMatch(/Queda: +USD 237\.88/);
    expect(text).toMatch(/TOTAL PAGADO: +\$1,910\.00/);
  });
});

describe('crédito del cliente', () => {
  it('vence según el día de la venta en Tijuana', () => {
    expect(creditDueDate('2026-12-16 03:00:00', 30)).toBe('2027-01-14');
    expect(creditDueDate('2026-12-15 19:00:00', null)).toBeNull();
  });
  it('pasa a pesos un límite en dólares y muestra si se pasó', () => {
    const row = { credit_enabled: 1, credit_amount: '10000.00', credit_currency: 'USD', credit_days: 45 };
    expect(creditSummary(row, 200000, 0, 19.1)).toMatchObject({ limit: 10000, limit_mxn: 191000, available_mxn: -9000 });
    expect(creditSummary(row, 5, 0, null)).toMatchObject({ limit: 10000, limit_mxn: null, available_mxn: null });
    expect(creditSummary({ ...row, credit_enabled: 0 }, 5, 0, 19.1).limit).toBeNull();
    expect(creditSummary(undefined, 5, 0, 19.1).limit).toBeNull();
  });
});
