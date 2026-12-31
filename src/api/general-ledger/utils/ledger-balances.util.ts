import type { LedgerAccountType, LedgerNature } from '../../../entities/general-ledger/ledger-account.entity';
import { round2 } from './ledger-postings.util';

export interface BalanceAccount {
  id: string;
  parent_id: string | null;
  code: string;
  name: string;
  type: LedgerAccountType;
  nature: LedgerNature;
  sat_code: string | null;
}

/** Importes de una cuenta sin contar sus subcuentas. Los saldos son cargos menos abonos. */
export interface AccountBalance {
  account_id: string;
  opening: number;
  debit: number;
  credit: number;
  /** Resultado de años anteriores que nadie ha traspasado a capital. Solo cuentas de resultados. */
  prior_result: number;
}

export interface TrialBalanceRow {
  /** null = renglón calculado, sin cuenta en el catálogo. */
  account_id: string | null;
  code: string;
  name: string;
  type: LedgerAccountType;
  nature: LedgerNature;
  level: number;
  has_children: boolean;
  /** Según la naturaleza de la cuenta: negativo = saldo contrario al normal. */
  opening: number;
  debit: number;
  credit: number;
  closing: number;
}

export interface TrialBalance {
  rows: TrialBalanceRow[];
  debit: number;
  credit: number;
  /** Suma de saldos finales deudores y acreedores. Deben ser iguales. */
  debit_balance: number;
  credit_balance: number;
}

const RESULT_TYPES: LedgerAccountType[] = ['income', 'cost', 'expense'];
export const PRIOR_RESULT_LABEL = 'Resultado de ejercicios anteriores por traspasar';

const byCode = (a: { code: string }, b: { code: string }) => a.code.localeCompare(b.code, 'es', { numeric: true });
const bySign = (nature: LedgerNature, value: number) => round2(nature === 'debit' ? value : -value);
const sumOf = <T>(rows: T[], pick: (row: T) => number) => round2(rows.reduce((sum, row) => sum + pick(row), 0));

/** Balanza de comprobación: cada cuenta suma a sus subcuentas. Omite las que no tienen saldo ni movimientos. */
export function buildTrialBalance(accounts: BalanceAccount[], balances: AccountBalance[]): TrialBalance {
  const byId = new Map(accounts.map((account) => [account.id, account]));
  const sums = new Map<string, { opening: number; debit: number; credit: number }>();
  for (const row of balances) {
    let current = byId.get(row.account_id);
    for (let depth = 0; current && depth < 10; depth++) {
      const total = sums.get(current.id) ?? { opening: 0, debit: 0, credit: 0 };
      total.opening += row.opening;
      total.debit += row.debit;
      total.credit += row.credit;
      sums.set(current.id, total);
      current = current.parent_id ? byId.get(current.parent_id) : undefined;
    }
  }

  const children = new Map<string | null, BalanceAccount[]>();
  for (const account of accounts) {
    const parent = account.parent_id && byId.has(account.parent_id) ? account.parent_id : null;
    children.set(parent, [...(children.get(parent) ?? []), account]);
  }
  const rows: TrialBalanceRow[] = [];
  const visit = (parent: string | null, level: number): void => {
    for (const account of [...(children.get(parent) ?? [])].sort(byCode)) {
      const total = sums.get(account.id);
      if (!total || (!round2(total.opening) && !round2(total.debit) && !round2(total.credit))) continue;
      const row: TrialBalanceRow = {
        account_id: account.id,
        code: account.code,
        name: account.name,
        type: account.type,
        nature: account.nature,
        level,
        has_children: false,
        opening: bySign(account.nature, total.opening),
        debit: round2(total.debit),
        credit: round2(total.credit),
        closing: bySign(account.nature, total.opening + total.debit - total.credit),
      };
      rows.push(row);
      const before = rows.length;
      visit(account.id, level + 1);
      row.has_children = rows.length > before;
    }
  };
  visit(null, 0);

  const prior = sumOf(balances, (row) => row.prior_result);
  if (prior) {
    rows.push({
      account_id: null,
      code: '',
      name: PRIOR_RESULT_LABEL,
      type: 'equity',
      nature: 'credit',
      level: 0,
      has_children: false,
      opening: -prior,
      debit: 0,
      credit: 0,
      closing: -prior,
    });
  }

  const net = [...balances.map((row) => round2(row.opening + row.debit - row.credit)), prior];
  return {
    rows,
    debit: sumOf(balances, (row) => row.debit),
    credit: sumOf(balances, (row) => row.credit),
    debit_balance: sumOf(net, (value) => Math.max(0, value)),
    credit_balance: sumOf(net, (value) => Math.max(0, -value)),
  };
}

export interface BalanceSheetLine {
  account_id: string | null;
  code: string;
  name: string;
  level: number;
  amount: number;
}

export interface BalanceSheetGroup {
  key: 'current_assets' | 'fixed_assets' | 'current_liabilities' | 'long_term_liabilities' | 'equity';
  label: string;
  total: number;
  lines: BalanceSheetLine[];
}

export interface BalanceSheet {
  assets: number;
  liabilities: number;
  equity: number;
  groups: BalanceSheetGroup[];
}

/** El código agrupador del SAT separa corto y largo plazo: activo desde 150, pasivo desde 250. */
function groupOf(account: { type: LedgerAccountType; code: string }): BalanceSheetGroup['key'] {
  const major = Number(/^\d{3}/.exec(account.code)?.[0] ?? 0);
  if (account.type === 'asset') return major >= 150 && major < 200 ? 'fixed_assets' : 'current_assets';
  if (account.type === 'liability') return major >= 250 && major < 300 ? 'long_term_liabilities' : 'current_liabilities';
  return 'equity';
}

/** Balance general al cierre del periodo. La utilidad del año entra al capital sin esperar el cierre anual. */
export function buildBalanceSheet(accounts: BalanceAccount[], balances: AccountBalance[]): BalanceSheet {
  const trial = buildTrialBalance(accounts, balances);
  const sat = new Map(accounts.map((account) => [account.id, account.sat_code || account.code]));
  const groups: BalanceSheetGroup[] = [
    { key: 'current_assets', label: 'Activo circulante', total: 0, lines: [] },
    { key: 'fixed_assets', label: 'Activo no circulante', total: 0, lines: [] },
    { key: 'current_liabilities', label: 'Pasivo a corto plazo', total: 0, lines: [] },
    { key: 'long_term_liabilities', label: 'Pasivo a largo plazo', total: 0, lines: [] },
    { key: 'equity', label: 'Capital contable', total: 0, lines: [] },
  ];
  let current = groups[0];
  let result = 0;
  for (const row of trial.rows) {
    if (RESULT_TYPES.includes(row.type)) {
      if (row.level === 0) result += row.nature === 'credit' ? row.closing : -row.closing;
      continue;
    }
    if (row.level === 0) {
      const code = (row.account_id && sat.get(row.account_id)) || row.code;
      current = groups.find((group) => group.key === groupOf({ type: row.type, code }))!;
    }
    if (!row.closing) continue;
    // Una cuenta complementaria (depreciación) resta en su grupo.
    const normal: LedgerNature = row.type === 'asset' ? 'debit' : 'credit';
    const amount = row.nature === normal ? row.closing : -row.closing;
    if (row.level === 0) current.total = round2(current.total + amount);
    current.lines.push({ account_id: row.account_id, code: row.code, name: row.name, level: row.level, amount });
  }
  result = round2(result);
  const equity = groups[4];
  if (result) {
    const name = result < 0 ? 'Pérdida del ejercicio' : 'Utilidad del ejercicio';
    equity.lines.push({ account_id: null, code: '', name, level: 0, amount: result });
    equity.total = round2(equity.total + result);
  }
  return {
    assets: round2(groups[0].total + groups[1].total),
    liabilities: round2(groups[2].total + groups[3].total),
    equity: equity.total,
    groups: groups.filter((group) => group.lines.length),
  };
}

/** Movimiento neto de cada cuenta de IVA en una póliza, en el sentido en que crece. */
export interface VatEntry {
  period: string;
  collected: number;
  paid: number;
  /** La póliza también mueve IVA pendiente de cobro o de pago. */
  has_pending: boolean;
}

export interface VatMonth {
  period: string;
  collected: number;
  paid: number;
  /** Positivo = a cargo; negativo = a favor. */
  difference: number;
}

/**
 * IVA de cada mes en flujo de efectivo: cobrado a clientes menos pagado a proveedores.
 * La póliza que salda el IVA del mes vacía esas cuentas y no cuenta como IVA nuevo. Si vacía las dos a la vez,
 * es la que salda aunque también mueva IVA pendiente.
 */
export function buildVatMonths(year: number, entries: VatEntry[]): VatMonth[] {
  return Array.from({ length: 12 }, (_, index) => {
    const period = `${year}-${String(index + 1).padStart(2, '0')}`;
    const rows = entries.filter(
      (row) =>
        row.period === period &&
        !(row.collected < 0 && row.paid < 0) &&
        (row.has_pending || (row.collected >= 0 && row.paid >= 0)),
    );
    const collected = sumOf(rows, (row) => row.collected);
    const paid = sumOf(rows, (row) => row.paid);
    return { period, collected, paid, difference: round2(collected - paid) };
  });
}
