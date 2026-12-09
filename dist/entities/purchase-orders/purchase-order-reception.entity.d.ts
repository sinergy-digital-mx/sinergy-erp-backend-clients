import { User } from '../users/user.entity';
export interface PurchaseOrderReceptionLine {
    line_item_id: string;
    product_id: string;
    product_name: string | null;
    uom_name: string | null;
    ordered_quantity: number;
    previously_received_quantity: number;
    received_quantity: number;
    rejected_quantity: number;
    accepted_quantity: number;
    shortage_quantity: number;
    rejection_reason: string | null;
    rejection_notes: string | null;
    batch_numbers: string[];
}
export type PurchaseOrderReceptionType = 'complete' | 'partial';
export declare class PurchaseOrderReception {
    id: string;
    tenant_id: string;
    purchase_order_id: string;
    reception_number: number;
    reception_type: PurchaseOrderReceptionType;
    shortage_reason: string | null;
    notes: string | null;
    total_received: number;
    total_rejected: number;
    total_shortage: number;
    lines: PurchaseOrderReceptionLine[];
    created_by_user: User | null;
    created_by: string | null;
    created_at: Date;
}
