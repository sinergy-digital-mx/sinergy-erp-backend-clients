import type { StatementSection, LedgerAccountType } from '../../../entities/general-ledger/ledger-account.entity';
import type { LedgerEntryStatus, LedgerEntryType } from '../../../entities/general-ledger/ledger-entry.entity';
import type { LedgerConcept, LedgerRule, LedgerRuleKey } from '../general-ledger.constants';
export declare class FiscalQueryDto {
    fiscal_configuration_id: string;
}
export declare class PeriodDto extends FiscalQueryDto {
    period: string;
}
export declare class GenerateEntriesDto extends PeriodDto {
    rules?: LedgerRuleKey[];
}
export declare class QueryEntriesDto extends PeriodDto {
    type?: LedgerEntryType;
    status?: LedgerEntryStatus;
    search?: string;
    page?: number;
    limit?: number;
}
export declare class EntryLineDto {
    account_id: string;
    reference?: string | null;
    description?: string | null;
    debit: number;
    credit: number;
    billing_branch_id?: string | null;
}
export declare class SaveEntryDto extends FiscalQueryDto {
    type: LedgerEntryType;
    date: string;
    concept: string;
    lines: EntryLineDto[];
}
export declare class PostEntriesDto extends FiscalQueryDto {
    ids: string[];
}
export declare class CancelEntryDto {
    reason: string;
}
export declare class SettingsDto extends FiscalQueryDto {
    cost_method?: 'purchases' | 'inventory';
    numbering?: 'month' | 'year';
    customer_accounts?: 'individual' | 'single';
    vendor_accounts?: 'individual' | 'single';
    accounts?: Partial<Record<LedgerConcept, string>>;
    rules?: LedgerRule[];
}
export declare class SaveAccountDto extends FiscalQueryDto {
    code: string;
    name: string;
    parent_id?: string | null;
    type: LedgerAccountType;
    nature: 'debit' | 'credit';
    statement_section?: StatementSection | null;
    sat_code?: string | null;
    is_postable: boolean;
    is_active: boolean;
}
export declare class StatementQueryDto extends FiscalQueryDto {
    year: number;
    drafts?: string;
}
export declare class AccountMovementsDto extends StatementQueryDto {
    from_month: number;
    to_month: number;
}
