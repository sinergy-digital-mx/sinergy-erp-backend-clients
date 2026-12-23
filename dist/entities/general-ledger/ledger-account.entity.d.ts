export type LedgerAccountType = 'asset' | 'liability' | 'equity' | 'income' | 'cost' | 'expense';
export type LedgerNature = 'debit' | 'credit';
export type LedgerPartyType = 'customer' | 'vendor';
export type StatementSection = 'revenue' | 'returns' | 'cost' | 'operating_expenses' | 'financial_income' | 'financial_expenses' | 'other_income' | 'other_expenses' | 'income_tax';
export declare class LedgerAccount {
    id: string;
    tenant_id: string;
    fiscal_configuration_id: string;
    parent_id: string | null;
    code: string;
    name: string;
    type: LedgerAccountType;
    nature: LedgerNature;
    statement_section: StatementSection | null;
    sat_code: string | null;
    is_postable: boolean;
    is_active: boolean;
    party_type: LedgerPartyType | null;
    party_id: string | null;
    created_at: Date;
    updated_at: Date;
}
