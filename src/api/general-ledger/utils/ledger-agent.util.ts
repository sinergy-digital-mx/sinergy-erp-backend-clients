import type { LedgerFilingKind } from '../../../entities/general-ledger/ledger-filing.entity';
import type { LedgerAccount } from '../../../entities/general-ledger/ledger-account.entity';
import { matchesWords, normalizeText } from '../../ai/utils/agent-input.util';
import { round2 } from './ledger-postings.util';

const PERIOD = /^\d{4}-(0[1-9]|1[0-2])$/;
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export const FILING_LABELS: Record<LedgerFilingKind, string> = {
  monthly_taxes: 'pago mensual de impuestos',
  diot: 'declaración de proveedores',
  catalog: 'catálogo de cuentas',
  trial_balance: 'balanza',
  annual: 'declaración anual',
};

export const monthLabel = (period: string): string => `${MONTHS[Number(period.slice(5)) - 1]} ${period.slice(0, 4)}`;

export const periodInput = (value: unknown, fallback: string): string =>
  typeof value === 'string' && PERIOD.test(value) ? value : fallback;

/** Lo que ya se presentó y que cambiaría si se mueve una póliza. El catálogo no depende de las pólizas. */
export function filingsThatLock(
  filings: Array<{ period: string; kind: LedgerFilingKind }>,
  period: string,
): LedgerFilingKind[] {
  return filings
    .filter(
      (filing) =>
        filing.kind !== 'catalog' &&
        // La anual se guarda en diciembre y cubre todo el año.
        (filing.kind === 'annual' ? filing.period.slice(0, 4) === period.slice(0, 4) : filing.period === period),
    )
    .map((filing) => filing.kind);
}

/** null = el mes acepta cambios. */
export function monthLockReason(period: string, closed: boolean, filed: LedgerFilingKind[]): string | null {
  const month = monthLabel(period);
  if (closed) return `${month} está cerrado. Para cambiar algo primero hay que reabrirlo en «Pólizas».`;
  if (filed.length) {
    return `${month} ya se presentó al SAT (${filed.map((kind) => FILING_LABELS[kind]).join(', ')}). Un cambio obligaría a una declaración complementaria: consúltalo con el contador y, si procede, quita la presentación en «Cierre del mes».`;
  }
  return null;
}

/** Cuenta por código exacto, nombre exacto o única coincidencia; si hay duda devuelve las opciones. */
export function resolveAccount(accounts: LedgerAccount[], value: string): { account?: LedgerAccount; options: LedgerAccount[] } {
  const search = normalizeText(value);
  if (!search) return { options: [] };
  const exact =
    accounts.find((account) => normalizeText(account.code) === search) ??
    single(accounts.filter((account) => normalizeText(account.name) === search));
  if (exact) return { account: exact, options: [] };
  const matches = accounts.filter((account) => matchesWords(`${account.code} ${account.name}`, value));
  return { account: single(matches), options: matches.slice(0, 10) };
}

const single = <T>(items: T[]): T | undefined => (items.length === 1 ? items[0] : undefined);

export interface DraftLineInput {
  account: string;
  debit: number;
  credit: number;
  description: string | null;
  reference: string | null;
}

/** Problema de los renglones que propone la IA; null = cuadran. */
export function lineProblem(lines: DraftLineInput[]): string | null {
  if (lines.length < 2) return 'La póliza necesita al menos dos movimientos.';
  if (lines.some((line) => line.debit < 0 || line.credit < 0)) return 'Los importes no pueden ser negativos.';
  if (lines.some((line) => line.debit > 0 === line.credit > 0)) return 'Cada movimiento lleva un cargo o un abono, no los dos.';
  const difference = round2(lines.reduce((sum, line) => sum + line.debit - line.credit, 0));
  if (difference) return `No cuadra: ${difference > 0 ? 'faltan abonos' : 'faltan cargos'} por ${Math.abs(difference).toFixed(2)}.`;
  return null;
}
