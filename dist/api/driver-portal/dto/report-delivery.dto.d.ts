import type { StopDeliveryReason, StopDeliveryStatus } from '../../../entities/logistics/shipping-stop.entity';
export declare class ReportDeliveryLineDto {
    sales_order_detail_id: string;
    delivered_quantity: number;
}
export declare class ReportDeliveryDto {
    status: StopDeliveryStatus;
    reason?: StopDeliveryReason | null;
    notes?: string | null;
    lines?: ReportDeliveryLineDto[];
}
