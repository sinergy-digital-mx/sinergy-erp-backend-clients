export declare class BankMovement {
    id: string;
    tenant_id: string;
    fiscal_configuration_id: string;
    bank_account_id: string;
    import_id: string;
    position: number;
    date: string;
    description: string;
    reference: string | null;
    amount: number;
    balance: number | null;
    fingerprint: string;
    entry_id: string | null;
    match_kind: 'auto' | 'manual' | 'none' | null;
    created_by: string | null;
    created_at: Date;
}
