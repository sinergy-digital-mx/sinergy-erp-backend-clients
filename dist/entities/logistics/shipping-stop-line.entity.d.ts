import { ShippingStop } from './shipping-stop.entity';
import type { StopDeliveryReason } from './shipping-stop.entity';
export declare const STOP_LINE_PENDING_ACTIONS: readonly ["redeliver", "drop"];
export type ShippingStopLinePendingAction = (typeof STOP_LINE_PENDING_ACTIONS)[number];
export type ShippingStopLineWasteStatus = 'pending' | 'registered';
export declare class ShippingStopLine {
    id: string;
    tenant_id: string;
    shipping_stop: ShippingStop;
    shipping_stop_id: string;
    sales_order_detail_id: string;
    product_id: string | null;
    ordered_quantity: number;
    reported_delivered_quantity: number | null;
    reported_returned_quantity: number | null;
    reported_reason: StopDeliveryReason | null;
    reported_notes: string | null;
    delivered_quantity: number | null;
    returned_good_quantity: number | null;
    returned_damaged_quantity: number | null;
    approved_reason: StopDeliveryReason | null;
    approved_notes: string | null;
    pending_action: ShippingStopLinePendingAction | null;
    restocked_quantity: number;
    waste_status: ShippingStopLineWasteStatus | null;
    waste_reference_id: string | null;
    created_at: Date;
    updated_at: Date;
}
