import type { LedgerFilingKind } from '../../../entities/general-ledger/ledger-filing.entity';
import type { LedgerAccount } from '../../../entities/general-ledger/ledger-account.entity';
export declare const FILING_LABELS: Record<LedgerFilingKind, string>;
export declare const monthLabel: (period: string) => string;
export declare const periodInput: (value: unknown, fallback: string) => string;
export declare function filingsThatLock(filings: Array<{
    period: string;
    kind: LedgerFilingKind;
}>, period: string): LedgerFilingKind[];
export declare function monthLockReason(period: string, closed: boolean, filed: LedgerFilingKind[]): string | null;
export declare function resolveAccount(accounts: LedgerAccount[], value: string): {
    account?: LedgerAccount;
    options: LedgerAccount[];
};
export interface DraftLineInput {
    account: string;
    debit: number;
    credit: number;
    description: string | null;
    reference: string | null;
}
export declare function lineProblem(lines: DraftLineInput[]): string | null;
