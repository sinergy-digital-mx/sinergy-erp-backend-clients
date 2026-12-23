import type { StatementSection } from '../../../entities/general-ledger/ledger-account.entity';
export interface StatementAccountRow {
    account_id: string;
    code: string;
    name: string;
    section: StatementSection;
    net_debit: number[];
}
export interface StatementLine {
    key: string;
    kind: 'section' | 'account' | 'subtotal';
    label: string;
    code?: string;
    account_id?: string;
    months: number[];
    note?: string;
}
export declare function buildIncomeStatement(rows: StatementAccountRow[]): StatementLine[];
