import type {
  LedgerConcept,
  LedgerGrouping,
  LedgerRule,
  LedgerRuleKey,
  LedgerSourceType,
} from '../general-ledger.constants';

export interface LedgerParty {
  type: 'customer' | 'vendor';
  id: string;
  name: string;
}

export interface Posting {
  concept: LedgerConcept;
  debit: number;
  credit: number;
}

/** Documento de origen ya traducido a cargos y abonos por concepto. */
export interface SourceDocument {
  rule: LedgerRuleKey;
  source_type: LedgerSourceType;
  source_id: string;
  /** AAAA-MM-DD. */
  date: string;
  due_date?: string;
  /** Mismo pago aunque venga en varios renglones. */
  payment_key?: string;
  folio: string;
  invoice_folio?: string | null;
  uuid?: string | null;
  rfc?: string | null;
  name: string;
  party: LedgerParty | null;
  billing_branch_id: string | null;
  total: number;
  postings: Posting[];
}

export interface PlannedEntry {
  key: string;
  rule: LedgerRule;
  date: string;
  concept: string;
  documents: SourceDocument[];
}

export interface PlannedLine {
  concept: LedgerConcept;
  party: LedgerParty | null;
  reference: string | null;
  description: string | null;
  debit: number;
  credit: number;
  billing_branch_id: string | null;
}

export const round2 = (value: number): number => {
  const rounded = Math.round((Math.abs(value) + Number.EPSILON) * 100) / 100;
  return rounded === 0 ? 0 : Math.sign(value) * rounded;
};

const debit = (concept: LedgerConcept, amount: number): Posting => ({ concept, debit: round2(amount), credit: 0 });
const credit = (concept: LedgerConcept, amount: number): Posting => ({ concept, debit: 0, credit: round2(amount) });

/** Quita renglones en cero, pasa los negativos al otro lado y manda los centavos sueltos a redondeo. */
export function balance(postings: Posting[]): Posting[] {
  const lines = postings
    .map((line) => {
      const net = round2(line.debit - line.credit);
      return { concept: line.concept, debit: net > 0 ? net : 0, credit: net < 0 ? -net : 0 };
    })
    .filter((line) => line.debit || line.credit);
  const difference = round2(lines.reduce((sum, line) => sum + line.debit - line.credit, 0));
  if (difference && Math.abs(difference) <= 1) {
    lines.push(difference > 0 ? credit('rounding', difference) : debit('rounding', -difference));
  }
  return lines;
}

export interface RateBase {
  rate: number;
  base: number;
}

/** Reparte la base entre 16, 8 y 0 según el peso de cada renglón; la suma siempre es exacta. */
export function splitBase(net: number, rates: RateBase[]): Record<'16' | '8' | '0', number> {
  const weights = { '16': 0, '8': 0, '0': 0 };
  for (const row of rates) {
    const key = row.rate >= 12 ? '16' : row.rate >= 4 ? '8' : '0';
    weights[key] += Math.max(0, row.base);
  }
  const total = weights['16'] + weights['8'] + weights['0'];
  const result = { '16': 0, '8': 0, '0': 0 };
  if (!total) {
    result['0'] = round2(net);
    return result;
  }
  const keys = (['16', '8', '0'] as const).filter((key) => weights[key] > 0);
  let left = round2(net);
  keys.forEach((key, index) => {
    const part = index === keys.length - 1 ? left : round2((net * weights[key]) / total);
    result[key] = part;
    left = round2(left - part);
  });
  return result;
}

/** Venta: cargo al cliente por el total; abono a ventas por tasa y a los impuestos por cobrar. */
export function salePostings(input: { total: number; vat: number; ieps: number; rates: RateBase[] }): Posting[] {
  const base = splitBase(round2(input.total - input.vat - input.ieps), input.rates);
  return balance([
    debit('customers', input.total),
    credit('sales_16', base['16']),
    credit('sales_8', base['8']),
    credit('sales_0', base['0']),
    credit('output_vat_pending', input.vat),
    credit('output_ieps_pending', input.ieps),
  ]);
}

export function creditNotePostings(input: { total: number; subtotal: number }): Posting[] {
  return balance([
    debit('sales_returns', input.subtotal),
    debit('output_vat_pending', input.total - input.subtotal),
    credit('customers', input.total),
  ]);
}

export const costPostings = (cost: number): Posting[] =>
  balance([debit('cost_of_sales', cost), credit('inventory', cost)]);

/** Compra: cargo a compras (o inventario) e impuestos por acreditar; abono al proveedor. */
export function purchasePostings(input: {
  total: number;
  vat: number;
  ieps: number;
  rates: RateBase[];
  import_costs: number;
  to_inventory: boolean;
}): Posting[] {
  const net = round2(input.total - input.vat - input.ieps);
  const base = splitBase(net, input.rates);
  const goods = input.to_inventory
    ? [debit('inventory', net + input.import_costs)]
    : [
        debit('purchases_16', base['16']),
        debit('purchases_8', base['8']),
        debit('purchases_0', base['0']),
        debit('import_costs', input.import_costs),
      ];
  return balance([
    ...goods,
    debit('input_vat_pending', input.vat),
    debit('input_ieps_pending', input.ieps),
    credit('vendors', input.total),
    credit('import_payables', input.import_costs),
  ]);
}

export interface MethodAmounts {
  cash: number;
  transfer: number;
  card: number;
  check: number;
}

const moneyPostings = (amounts: MethodAmounts, side: typeof debit): Posting[] => [
  side('cash', amounts.cash),
  side('bank_transfer', amounts.transfer),
  side('bank_card', amounts.card),
  side('bank_check', amounts.check),
];

/** Al cobrar o pagar, el impuesto pasa de pendiente a efectivo en la misma proporción. */
export const taxShare = (tax: number, amount: number, total: number): number =>
  total > 0 ? round2(tax * Math.min(1, amount / total)) : 0;

/** Cobro: entra a caja o bancos (o sale del anticipo) y baja el saldo del cliente. */
export function collectionPostings(input: {
  amount: number;
  methods: MethodAmounts | null;
  order_total: number;
  vat: number;
  ieps: number;
}): Posting[] {
  const vat = taxShare(input.vat, input.amount, input.order_total);
  const ieps = taxShare(input.ieps, input.amount, input.order_total);
  return balance([
    ...(input.methods ? moneyPostings(input.methods, debit) : [debit('customer_advances', input.amount)]),
    credit('customers', input.amount),
    debit('output_vat_pending', vat),
    credit('output_vat_collected', vat),
    debit('output_ieps_pending', ieps),
    credit('output_ieps_collected', ieps),
  ]);
}

export const advancePostings = (amount: number, methods: MethodAmounts): Posting[] =>
  balance([...moneyPostings(methods, debit), credit('customer_advances', amount)]);

/**
 * Pago a proveedor: baja el pasivo al tipo de cambio de la compra y sale el dinero al del pago;
 * la diferencia es utilidad o pérdida cambiaria.
 */
export function vendorPaymentPostings(input: {
  amount: number;
  purchase_rate: number;
  payment_rate: number;
  method: keyof MethodAmounts;
  order_total: number;
  vat: number;
  ieps: number;
}): Posting[] {
  const owed = round2(input.amount * input.purchase_rate);
  const paid = round2(input.amount * input.payment_rate);
  const vat = taxShare(input.vat, input.amount, input.order_total) * input.purchase_rate;
  const ieps = taxShare(input.ieps, input.amount, input.order_total) * input.purchase_rate;
  const methods = { cash: 0, transfer: 0, card: 0, check: 0, [input.method]: paid };
  return balance([
    debit('vendors', owed),
    ...moneyPostings(methods, credit),
    debit('exchange_loss', Math.max(0, paid - owed)),
    credit('exchange_gain', Math.max(0, owed - paid)),
    debit('input_vat_paid', vat),
    credit('input_vat_pending', vat),
    debit('input_ieps_paid', ieps),
    credit('input_ieps_pending', ieps),
  ]);
}

export const outflowPostings = (amount: number, isVoucher: boolean): Posting[] =>
  balance([debit(isVoucher ? 'cash_voucher' : 'cash_expense', amount), credit('cash', amount)]);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Formato de fechas del sistema: Aug 3 26. */
export function shortDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return `${MONTHS[month - 1]} ${day} ${String(year).slice(2)}`;
}

export function addDays(date: string, days: number): string {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function mondayOf(date: string): string {
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  return addDays(date, -((weekday + 6) % 7));
}

function groupKey(document: SourceDocument, grouping: LedgerGrouping): string {
  switch (grouping) {
    case 'day':
      return document.date;
    case 'week':
      return mondayOf(document.date);
    case 'month':
      return 'month';
    case 'due_date':
      return document.due_date ?? document.date;
    case 'payment':
      return `${document.date}|${document.payment_key ?? document.source_id}`;
    default:
      return document.source_id;
  }
}

/** Junta los documentos en pólizas. Nunca mezcla meses. */
export function planEntries(documents: SourceDocument[], rule: LedgerRule): PlannedEntry[] {
  const groups = new Map<string, SourceDocument[]>();
  for (const document of documents) {
    if (!document.postings.length) continue;
    const key = `${document.date.slice(0, 7)}|${groupKey(document, rule.grouping)}`;
    const group = groups.get(key);
    if (group) group.push(document);
    else groups.set(key, [document]);
  }
  return [...groups.entries()]
    .map(([key, group]) => {
      const sorted = [...group].sort((a, b) => a.date.localeCompare(b.date) || a.folio.localeCompare(b.folio));
      const date = sorted[sorted.length - 1].date;
      return { key, rule, date, concept: buildConcept(rule, date, sorted), documents: sorted };
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
}

function buildConcept(rule: LedgerRule, date: string, documents: SourceDocument[]): string {
  const first = documents[0];
  const names = new Set(documents.map((document) => document.name));
  const span =
    first.date === date ? shortDate(date) : `${shortDate(first.date)} AL ${shortDate(date)}`;
  return rule.concept
    .replace(/\{fecha\}/g, span)
    .replace(/\{vencimiento\}/g, shortDate(first.due_date ?? date))
    .replace(/\{nombre\}/g, names.size === 1 ? first.name : `${first.name} Y ${names.size - 1} MÁS`)
    .replace(/\{folio\}/g, documents.length === 1 ? first.folio : `${first.folio} Y ${documents.length - 1} MÁS`)
    .toUpperCase()
    .slice(0, 200);
}

/** Movimientos de la póliza: uno por documento, o sumados por cuenta. */
export function buildLines(entry: PlannedEntry): PlannedLine[] {
  const lines = entry.documents.flatMap((document) =>
    document.postings.map((posting) => ({
      concept: posting.concept,
      party: posting.concept === 'customers' || posting.concept === 'vendors' ? document.party : null,
      reference: (document.invoice_folio || document.folio).slice(0, 60),
      description: document.name.slice(0, 200),
      debit: posting.debit,
      credit: posting.credit,
      billing_branch_id: document.billing_branch_id,
    })),
  );
  if (entry.rule.detail === 'document') return lines;

  const merged = new Map<string, PlannedLine>();
  for (const line of lines) {
    const side = line.debit ? 'debit' : 'credit';
    const key = [line.concept, line.party?.id ?? '', line.billing_branch_id ?? '', side].join('|');
    const current = merged.get(key);
    if (current) {
      current.debit = round2(current.debit + line.debit);
      current.credit = round2(current.credit + line.credit);
    } else {
      merged.set(key, { ...line, reference: null, description: line.party?.name ?? null });
    }
  }
  return [...merged.values()].sort((a, b) => Number(b.debit > 0) - Number(a.debit > 0));
}

export function totals(lines: Array<{ debit: number; credit: number }>): { debit: number; credit: number } {
  return {
    debit: round2(lines.reduce((sum, line) => sum + Number(line.debit || 0), 0)),
    credit: round2(lines.reduce((sum, line) => sum + Number(line.credit || 0), 0)),
  };
}
