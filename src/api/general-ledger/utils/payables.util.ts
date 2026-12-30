import { round2 } from './ledger-postings.util';

/** late_*: días de atraso (1 a 7, 8 a 14, 15 a 21, más) · soon: vence en 10 días o menos · later: después. */
export type PayableBucket = 'late_7' | 'late_14' | 'late_21' | 'late_more' | 'soon' | 'later' | 'no_date';

const SOON_DAYS = 10;

export interface PayableItem {
  id: string;
  kind: 'purchase' | 'invoice';
  folio: string;
  invoice_folio: string | null;
  uuid: string | null;
  /** PUE = debía pagarse el mes en que se facturó; PPD = a crédito. */
  payment_method: string | null;
  date: string;
  due_date: string | null;
  currency: string;
  total: number;
  paid: number;
  pending: number;
  bucket: PayableBucket;
  /** Días de atraso, 0 si no ha vencido. */
  days_late: number;
}

export const endOfMonth = (date: string): string => {
  const [year, month] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
};

/** Una factura de contado (PUE) vence a más tardar el último día del mes en que se emitió. */
export function dueDate(input: { method: string | null; invoiced_on: string; credit_from: string; credit_days: number | null }): string | null {
  const credit = input.credit_days === null ? null : plusDays(input.credit_from, input.credit_days);
  if (input.method !== 'PUE') return credit;
  const limit = endOfMonth(input.invoiced_on);
  return credit && credit < limit ? credit : limit;
}

const plusDays = (date: string, days: number): string => new Date(Date.parse(`${date}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

export function bucketOf(due: string | null, today: string): { bucket: PayableBucket; days_late: number } {
  if (!due) return { bucket: 'no_date', days_late: 0 };
  const days = Math.round((Date.parse(`${due}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  if (days >= 0) return { bucket: days <= SOON_DAYS ? 'soon' : 'later', days_late: 0 };
  const late = -days;
  return { bucket: late <= 7 ? 'late_7' : late <= 14 ? 'late_14' : late <= 21 ? 'late_21' : 'late_more', days_late: late };
}

export function sumBuckets(items: PayableItem[]): Record<PayableBucket, number> {
  const totals: Record<PayableBucket, number> = { late_7: 0, late_14: 0, late_21: 0, late_more: 0, soon: 0, later: 0, no_date: 0 };
  for (const item of items) if (item.currency === 'MXN') totals[item.bucket] = round2(totals[item.bucket] + item.pending);
  return totals;
}
