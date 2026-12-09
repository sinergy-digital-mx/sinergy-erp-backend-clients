import { resolveStoredContractCurrency } from '../contract-currency.util';
import {
  buildMonthlyIncomeAnalysis,
  MonthlyIncomeAnalysis,
  MonthlyIncomeContractRow,
  MonthlyIncomePaymentInput,
} from './contract-monthly-income.util';

/** Cuota HOA leída de la BD, con el nombre del lote del contrato. */
export interface HoaMonthlyQuotaInput extends MonthlyIncomePaymentInput {
  property_name?: string | null;
}

/** Cuota HOA con dinero cobrado cuya fecha de pago cae en el mes. */
export interface HoaMonthlyReceiptInput {
  currency?: string | null;
  due_date: string;
  amount_paid: number;
}

export interface HoaMonthlyContractRow extends MonthlyIncomeContractRow {
  property_name: string;
}

/** Lo que entró en el mes por fecha de pago, separado por el mes al que corresponde la cuota. */
export interface HoaMonthlyReceivedSummary {
  currency: string;
  total: number;
  quotas: number;
  for_month: number;
  for_prior: number;
  for_future: number;
}

export interface HoaMonthlyAnalysis extends Omit<MonthlyIncomeAnalysis, 'contracts' | 'unscheduled'> {
  contracts: HoaMonthlyContractRow[];
  received: HoaMonthlyReceivedSummary[];
}

function money(value: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}

function monthBounds(year: number, month: number): { start: string; end: string } {
  const start = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const end = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return { start, end };
}

/**
 * Corte mensual de cuotas de mantenimiento (HOA). Usa el mismo cálculo que las
 * mensualidades: lo del mes por fecha de vencimiento y el atraso de meses anteriores.
 * Además suma lo que entró en el mes por fecha de pago (incluye atrasos y adelantos).
 */
export function buildHoaMonthlyAnalysis(input: {
  year: number;
  month: number;
  quotas: HoaMonthlyQuotaInput[];
  receipts: HoaMonthlyReceiptInput[];
}): HoaMonthlyAnalysis {
  const base = buildMonthlyIncomeAnalysis({
    year: input.year,
    month: input.month,
    payments: input.quotas,
  });

  const propertyByContract = new Map<string, string>();
  for (const quota of input.quotas) {
    const name = (quota.property_name || '').trim();
    if (name && !propertyByContract.has(quota.contract_id)) {
      propertyByContract.set(quota.contract_id, name);
    }
  }

  const contracts: HoaMonthlyContractRow[] = base.contracts.map((row) => ({
    ...row,
    property_name: propertyByContract.get(row.contract_id) ?? '',
  }));

  const { start, end } = monthBounds(input.year, input.month);
  const receivedByCurrency = new Map<string, HoaMonthlyReceivedSummary>();
  for (const receipt of input.receipts) {
    const paid = money(receipt.amount_paid);
    if (paid <= 0) continue;
    const currency = resolveStoredContractCurrency(receipt.currency);
    const summary =
      receivedByCurrency.get(currency) ??
      { currency, total: 0, quotas: 0, for_month: 0, for_prior: 0, for_future: 0 };
    const due = String(receipt.due_date || '').slice(0, 10);
    summary.total = money(summary.total + paid);
    summary.quotas += 1;
    if (due < start) summary.for_prior = money(summary.for_prior + paid);
    else if (due > end) summary.for_future = money(summary.for_future + paid);
    else summary.for_month = money(summary.for_month + paid);
    receivedByCurrency.set(currency, summary);
  }

  return {
    year: base.year,
    month: base.month,
    month_label: base.month_label,
    currencies: base.currencies,
    contracts,
    received: [...receivedByCurrency.values()].sort((a, b) => b.total - a.total),
  };
}
