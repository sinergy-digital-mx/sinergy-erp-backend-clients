import { LedgerEntryDocument } from './ledger-entry-document.entity';
import { LedgerEntryLine } from './ledger-entry-line.entity';
export type LedgerEntryType = 'journal' | 'income' | 'expense';
export type LedgerEntryStatus = 'draft' | 'posted' | 'cancelled';
export declare class LedgerEntry {
    id: string;
    tenant_id: string;
    fiscal_configuration_id: string;
    type: LedgerEntryType;
    number: number | null;
    number_scope: string | null;
    date: string;
    period: string;
    concept: string;
    status: LedgerEntryStatus;
    rule_key: string | null;
    is_edited: boolean;
    total_debit: number;
    total_credit: number;
    document_count: number;
    created_by: string | null;
    posted_by: string | null;
    posted_at: Date | null;
    cancel_reason: string | null;
    lines: LedgerEntryLine[];
    documents: LedgerEntryDocument[];
    created_at: Date;
    updated_at: Date;
}
