export type CreditNoteRequestStatus = 'approval' | 'ready' | 'rejected' | 'discarded' | 'stamped';
export type CreditNoteOrigin = 'return' | 'claim';
export interface CreditNoteLine {
    concept: number;
    description: string;
    unit: string;
    quantity: number;
    unit_price: number | null;
    base: number;
    tax: number;
    total: number;
}
export declare class CreditNoteRequest {
    id: string;
    tenant_id: string;
    customer_id: number;
    invoice_id: string;
    sales_order_id: string;
    origin: CreditNoteOrigin;
    reason_code: string;
    notes: string | null;
    status: CreditNoteRequestStatus;
    amount: number;
    currency: string;
    lines: CreditNoteLine[];
    credit_note_id: string | null;
    requested_by: string;
    approved_by: string | null;
    approved_at: Date | null;
    resolution_note: string | null;
    stamped_by: string | null;
    stamped_at: Date | null;
    created_at: Date;
}
