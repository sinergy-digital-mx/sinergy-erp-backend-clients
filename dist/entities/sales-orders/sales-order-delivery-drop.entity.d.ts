export type SalesOrderDeliveryDropStatus = 'applied' | 'credit_note';
export declare class SalesOrderDeliveryDrop {
    id: string;
    tenant_id: string;
    sales_order_id: string;
    sales_order_detail_id: string;
    quantity: number;
    quantity_base: number;
    amount: number;
    source: 'return' | 'redelivery_cancelled';
    source_id: string | null;
    status: SalesOrderDeliveryDropStatus;
    reason: string | null;
    created_by: string | null;
    created_at: Date;
    applied_at: Date | null;
    credit_note_request_id: string | null;
}
