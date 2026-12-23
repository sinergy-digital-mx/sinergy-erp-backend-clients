import type { LedgerAccountType, LedgerNature } from '../../../entities/general-ledger/ledger-account.entity';
export interface BalanceAccount {
    id: string;
    parent_id: string | null;
    code: string;
    name: string;
    type: LedgerAccountType;
    nature: LedgerNature;
    sat_code: string | null;
}
export interface AccountBalance {
    account_id: string;
    opening: number;
    debit: number;
    credit: number;
    prior_result: number;
}
export interface TrialBalanceRow {
    account_id: string | null;
    code: string;
    name: string;
    type: LedgerAccountType;
    nature: LedgerNature;
    level: number;
    has_children: boolean;
    opening: number;
    debit: number;
    credit: number;
    closing: number;
}
export interface TrialBalance {
    rows: TrialBalanceRow[];
    debit: number;
    credit: number;
    debit_balance: number;
    credit_balance: number;
}
export declare const PRIOR_RESULT_LABEL = "Resultado de ejercicios anteriores por traspasar";
export declare function buildTrialBalance(accounts: BalanceAccount[], balances: AccountBalance[]): TrialBalance;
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
export declare function buildBalanceSheet(accounts: BalanceAccount[], balances: AccountBalance[]): BalanceSheet;
export interface VatEntry {
    period: string;
    collected: number;
    paid: number;
    has_pending: boolean;
}
export interface VatMonth {
    period: string;
    collected: number;
    paid: number;
    difference: number;
}
export declare function buildVatMonths(year: number, entries: VatEntry[]): VatMonth[];
