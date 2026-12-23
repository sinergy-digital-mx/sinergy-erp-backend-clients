import { LedgerEntry } from './ledger-entry.entity';
export declare class LedgerEntryLine {
    id: string;
    entry_id: string;
    entry: LedgerEntry;
    line_number: number;
    account_id: string;
    reference: string | null;
    description: string | null;
    debit: number;
    credit: number;
    billing_branch_id: string | null;
}
