export type PosCancellationStatus = 'pending' | 'approved' | 'rejected';
export declare class PosCancellationRequest {
    id: string;
    tenant_id: string;
    sales_order_id: string | null;
    quotation_id: string | null;
    billing_branch_id: string | null;
    folio: string | null;
    amount: number;
    reason: string | null;
    status: PosCancellationStatus;
    requested_by: string;
    resolved_by: string | null;
    resolved_at: Date | null;
    resolution_note: string | null;
    pos_daily_shift_id: string | null;
    created_at: Date;
}
