export type PosCashOutflowReason = 'expense' | 'voucher';
export declare class PosCashOutflow {
    id: string;
    tenant_id: string;
    pos_daily_shift_id: string;
    currency: 'MXN' | 'USD';
    amount: number;
    reason: PosCashOutflowReason;
    comment: string | null;
    created_by: string;
    created_at: Date;
}
