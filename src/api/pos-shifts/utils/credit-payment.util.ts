import { compactMoneyLine, wrapLines } from '../../sales-orders/utils/escpos.util';
import { formatCorteDate, formatCorteTime, toUtcDate } from './direct-sale-corte-ticket.util';
import { isInvoiceVigente } from '../../sales-orders/utils/credit-note.util';
import { getTodayDateString } from './unclosed-shift-alert';
import { roundPosMoney } from './cash-drawer';

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export function creditPaymentFolio(number: number, series?: string | null): string {
  return `PC-${series ? `${series}-` : ''}${String(number).padStart(6, '0')}`;
}

/** Pesos por dólar para abonar a una orden: el de la orden si es en dólares; si no, el del día. */
export function orderPaymentRate(
  order: { currency?: string | null; exchange_rate?: number | string | null },
  dailyRate: number | null,
): number | null {
  const own = order.currency === 'USD' ? Number(order.exchange_rate) : 0;
  return own > 0 ? own : dailyRate;
}

/** Saldo en dólares, hacia arriba al centavo: pagarlo liquida la orden. */
export function pendingInUsd(pendingMxn: number, rate: number): number {
  return Math.ceil(round(pendingMxn) / rate * 100 - 1e-6) / 100;
}

/** Orden en dólares: el saldo se debe en dólares y en pesos se paga al tipo de cambio del día. */
export interface UsdDebtRates {
  /** Tipo de cambio de la factura (o de la orden, si no hay): el saldo está en pesos a este. */
  invoice: number;
  /** Del día del pago. */
  today: number;
}

/** Pesos que hay que pagar hoy para liquidar un saldo en dólares. */
export function pendingToday(pendingMxn: number, rates: UsdDebtRates): number {
  return round((pendingMxn / rates.invoice) * rates.today);
}

/** Pesos recibidos hoy → pesos que bajan del saldo de la orden. `null` si pasan de lo que se debe. */
export function appliedAtTodayRate(amount: number, pendingMxn: number, rates: UsdDebtRates): number | null {
  const due = pendingToday(pendingMxn, rates);
  if (amount > due + 0.001) return null;
  return amount > due - 0.001
    ? round(pendingMxn)
    : Math.min(round((amount / rates.today) * rates.invoice), round(pendingMxn));
}

/** Pesos que se aplican al saldo. `null` si el importe pasa del saldo. */
export function appliedMxn(amount: number, currency: 'MXN' | 'USD', pendingMxn: number, rate: number | null): number | null {
  if (currency === 'MXN') return amount > pendingMxn + 0.001 ? null : round(amount);
  if (!rate) return null;
  const pending = pendingInUsd(pendingMxn, rate);
  if (amount > pending + 0.001) return null;
  return amount > pending - 0.001 ? round(pendingMxn) : Math.min(round(amount * rate), round(pendingMxn));
}

/** Pesos que bajan del saldo de la orden, según la moneda recibida y si la orden es en dólares. */
export function appliedToBalance(
  amount: number,
  currency: 'MXN' | 'USD',
  pendingMxn: number,
  usdDebt: UsdDebtRates | null,
  rate: number | null,
): number | null {
  return currency === 'MXN' && usdDebt
    ? appliedAtTodayRate(amount, pendingMxn, usdDebt)
    : appliedMxn(amount, currency, pendingMxn, usdDebt?.invoice ?? rate);
}

export interface RatedInvoice {
  tipo_comprobante: string | null;
  invoice_role: string | null;
  stamp_status: string;
  sat_status: string | null;
  currency: string | null;
  /** `TipoCambio="19.1"`, tal como viene en el XML. */
  rate_attribute: string | null;
}

export interface RatedOrder {
  currency?: string | null;
  exchange_rate?: number | string | null;
}

/**
 * Tipo de cambio al que está en pesos el saldo de una orden que se debe en dólares: el de su factura
 * vigente o, sin factura, el de la orden. `null` si se debe en pesos.
 */
export function usdDebtRate(invoices: RatedInvoice[], order: RatedOrder): number | null {
  const income = invoices.find(
    (invoice) => (invoice.tipo_comprobante || 'I') === 'I' && invoice.invoice_role !== 'advance' && isInvoiceVigente(invoice),
  );
  if ((income ?? order).currency !== 'USD') return null;
  const own = Number(/[0-9.]+/.exec(income?.rate_attribute ?? '')?.[0]);
  return (own > 1 ? own : Number(order.exchange_rate)) || null;
}

export function usdDebtRates(
  invoices: RatedInvoice[],
  order: RatedOrder,
  dailyRate: number | null,
): UsdDebtRates | null {
  const invoice = usdDebtRate(invoices, order);
  return invoice && dailyRate ? { invoice, today: dailyRate } : null;
}

export interface CreditPaymentTicket {
  folio: string;
  created_at: Date | string;
  customer_name: string;
  cashier_name: string;
  branch_name: string;
  method_label: string;
  reference: string | null;
  currency: 'MXN' | 'USD';
  amount: number;
  exchange_rate: number | null;
  amount_mxn: number;
  /** `balance_usd` si la orden es en dólares. */
  lines: Array<{ folio: string; invoice: string | null; amount_mxn: number; balance_mxn: number; balance_usd?: number | null }>;
  /** Lo que el cliente sigue debiendo en total. */
  customer_balance_mxn: number | null;
  complements: Array<{ folio: string; uuid: string }>;
  complement_pending: boolean;
}

const money = (value: number) =>
  `$${(Number(value) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const row = (label: string, value: string) =>
  compactMoneyLine(label, value).split('\n').map((line) => `!N!${line}`).join('\n');

const text = (value: string, style = 'N') => wrapLines(value).map((line) => `!${style}!${line}`);

const balanceText = (line: CreditPaymentTicket['lines'][number]) => {
  if (line.balance_mxn <= 0.004) return 'Liquidada';
  return line.balance_usd != null ? `USD ${line.balance_usd.toFixed(2)}` : money(line.balance_mxn);
};

/** Recibo único del pago: cada folio con lo aplicado y lo que queda debiendo. */
export function buildCreditPaymentTicketLines(ticket: CreditPaymentTicket): string[] {
  const usd = ticket.currency === 'USD';
  const lines = [
    '!CB!RECIBO DE PAGO A CREDITO',
    `!CB!${ticket.folio}`,
    `!C!${formatCorteDate(getTodayDateString(toUtcDate(ticket.created_at)))} ${formatCorteTime(ticket.created_at)}`,
    ...(ticket.branch_name ? text(ticket.branch_name, 'C') : []),
    '',
    ...text(`Cliente: ${ticket.customer_name}`),
    ...(ticket.cashier_name ? text(`Recibe: ${ticket.cashier_name}`) : []),
    ...text(`Forma de pago: ${ticket.method_label}`),
    ...(ticket.reference ? text(`Referencia: ${ticket.reference}`) : []),
    '',
  ];
  for (const line of ticket.lines) {
    lines.push(
      ...text(line.invoice ? `${line.folio}  Factura ${line.invoice}` : line.folio),
      row('  Abono:', money(line.amount_mxn)),
      row('  Queda:', balanceText(line)),
    );
  }
  lines.push('');
  if (usd) lines.push(row('RECIBIDO:', `USD ${ticket.amount.toFixed(2)}`));
  if (ticket.exchange_rate) lines.push(row('Tipo de cambio del dia:', String(Number(ticket.exchange_rate))));
  lines.push(row(usd ? 'Aplicado en pesos:' : 'TOTAL PAGADO:', money(ticket.amount_mxn)));
  if (ticket.customer_balance_mxn != null) {
    lines.push(row('Saldo del cliente hoy:', money(ticket.customer_balance_mxn)));
  }
  for (const complement of ticket.complements) {
    lines.push('', ...text(`Complemento de pago ${complement.folio}`), ...text(complement.uuid));
  }
  if (ticket.complement_pending) {
    lines.push('', ...text('Complemento de pago pendiente de timbrar'));
  }
  return [...lines, '', '', '!C!______________________', '!C!Firma'];
}

/** Fecha en que vence la orden: día de la venta más los días de crédito. */
export function creditDueDate(createdAt: Date | string, days: number | null): string | null {
  if (days == null) return null;
  const date = new Date(`${getTodayDateString(toUtcDate(createdAt))}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + Number(days));
  return date.toISOString().slice(0, 10);
}

export interface CreditLimitRow {
  credit_enabled: number | boolean;
  credit_amount: number | string | null;
  credit_currency: string | null;
  credit_days: number | null;
}

/** Límite, usado y disponible en pesos. Un límite en dólares se pasa con el tipo de cambio del día. */
export function creditSummary(row: CreditLimitRow | undefined, used: number, overdue: number, dailyRate: number | null) {
  const limit = row && Number(row.credit_enabled) ? Number(row.credit_amount ?? 0) : 0;
  const currency = row?.credit_currency === 'USD' ? 'USD' : 'MXN';
  const rate = currency === 'USD' ? dailyRate : 1;
  const limitMxn = limit > 0 && rate ? roundPosMoney(limit * rate) : null;
  return {
    limit: limit > 0 ? limit : null,
    currency,
    limit_mxn: limitMxn,
    days: row?.credit_days ?? null,
    used_mxn: used,
    available_mxn: limitMxn == null ? null : roundPosMoney(limitMxn - used),
    overdue_mxn: overdue,
  };
}
