import type { LedgerConcept, LedgerRule } from '../../api/general-ledger/general-ledger.constants';
export declare class LedgerSettings {
    id: string;
    tenant_id: string;
    fiscal_configuration_id: string;
    cost_method: 'purchases' | 'inventory';
    numbering: 'month' | 'year';
    customer_accounts: 'individual' | 'single';
    vendor_accounts: 'individual' | 'single';
    accounts: Partial<Record<LedgerConcept, string>>;
    rules: LedgerRule[];
    updated_by: string | null;
    created_at: Date;
    updated_at: Date;
}
