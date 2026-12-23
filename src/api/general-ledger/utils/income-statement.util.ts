import type { StatementSection } from '../../../entities/general-ledger/ledger-account.entity';
import { round2 } from './ledger-postings.util';

export interface StatementAccountRow {
  account_id: string;
  code: string;
  name: string;
  section: StatementSection;
  /** Cargos menos abonos de enero a diciembre. */
  net_debit: number[];
}

export interface StatementLine {
  key: string;
  kind: 'section' | 'account' | 'subtotal';
  label: string;
  code?: string;
  account_id?: string;
  /** Un importe por mes, ya con el signo con el que se lee en el estado. */
  months: number[];
  note?: string;
}

const SECTIONS: Array<
  | { section: StatementSection; label: string; sign: 1 | -1 }
  | { subtotal: string; label: string }
> = [
  { section: 'revenue', label: 'Ventas', sign: 1 },
  { section: 'returns', label: 'Devoluciones y descuentos', sign: -1 },
  { subtotal: 'net_sales', label: 'Ventas netas' },
  { section: 'cost', label: 'Costo de ventas', sign: -1 },
  { subtotal: 'gross_profit', label: 'Utilidad bruta' },
  { section: 'operating_expenses', label: 'Gastos de operación', sign: -1 },
  { subtotal: 'operating_profit', label: 'Utilidad de operación' },
  { section: 'financial_income', label: 'Productos financieros', sign: 1 },
  { section: 'financial_expenses', label: 'Gastos financieros', sign: -1 },
  { section: 'other_income', label: 'Otros ingresos', sign: 1 },
  { section: 'other_expenses', label: 'Otros gastos', sign: -1 },
  { subtotal: 'profit_before_tax', label: 'Utilidad antes de impuestos' },
  { section: 'income_tax', label: 'Impuestos a la utilidad', sign: -1 },
  { subtotal: 'net_profit', label: 'Utilidad neta' },
];

const zero = (): number[] => Array<number>(12).fill(0);
const add = (a: number[], b: number[]): number[] => a.map((value, index) => round2(value + b[index]));

/**
 * Estado de resultados por mes. Ingresos y gastos salen en positivo; los subtotales
 * suman los ingresos y restan costos y gastos.
 */
export function buildIncomeStatement(rows: StatementAccountRow[]): StatementLine[] {
  const lines: StatementLine[] = [];
  let running = zero();
  for (const item of SECTIONS) {
    if ('subtotal' in item) {
      lines.push({ key: item.subtotal, kind: 'subtotal', label: item.label, months: [...running] });
      continue;
    }
    const accounts = rows
      .filter((row) => row.section === item.section && row.net_debit.some((value) => round2(value) !== 0))
      .sort((a, b) => a.code.localeCompare(b.code, 'es', { numeric: true }))
      .map((row) => ({
        key: row.account_id,
        kind: 'account' as const,
        label: row.name,
        code: row.code,
        account_id: row.account_id,
        months: row.net_debit.map((value) => round2(item.sign === 1 ? -value : value)),
      }));
    const total = accounts.reduce((sum, account) => add(sum, account.months), zero());
    running = add(running, total.map((value) => value * item.sign));
    // Los renglones que casi nunca se usan solo salen si tienen movimiento.
    const always = ['revenue', 'cost', 'operating_expenses'].includes(item.section);
    if (always || accounts.length) {
      lines.push({ key: item.section, kind: 'section', label: item.label, months: total }, ...accounts);
    }
  }
  return lines;
}
