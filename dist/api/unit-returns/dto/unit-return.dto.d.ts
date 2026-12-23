import type { ShippingStopLinePendingAction } from '../../../entities/logistics/shipping-stop-line.entity';
import type { StopDeliveryReason, StopDeliveryStatus } from '../../../entities/logistics/shipping-stop.entity';
export declare const UNIT_RETURN_LIST_STATUSES: readonly ["pending", "closed", "all"];
export type UnitReturnListStatus = (typeof UNIT_RETURN_LIST_STATUSES)[number];
export declare class QueryUnitReturnsDto {
    status?: UnitReturnListStatus;
    billing_branch_id?: string;
    driver_id?: string;
    date_from?: string;
    date_to?: string;
    page?: number;
    limit?: number;
}
export declare class QueryUnitReturnStatsDto {
    billing_branch_id?: string;
}
export declare class ApproveStopLineDto {
    sales_order_detail_id: string;
    delivered_quantity: number;
    returned_good_quantity: number;
    returned_damaged_quantity: number;
    pending_action?: ShippingStopLinePendingAction | null;
    reason?: StopDeliveryReason | null;
    reason_notes?: string | null;
}
export declare class ApproveStopDto {
    status: StopDeliveryStatus;
    notes?: string | null;
    lines?: ApproveStopLineDto[];
}
export declare class CloseUnitReturnDto {
    notes?: string | null;
}
