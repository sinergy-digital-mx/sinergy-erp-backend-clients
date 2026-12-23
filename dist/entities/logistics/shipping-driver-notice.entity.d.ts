export declare const DRIVER_NOTICE_KINDS: readonly ["stop_removed", "stop_added", "trip_removed", "trip_assigned", "trip_cancelled"];
export type DriverNoticeKind = (typeof DRIVER_NOTICE_KINDS)[number];
export declare class ShippingDriverNotice {
    id: string;
    tenant_id: string;
    driver_id: string;
    shipping_id: string | null;
    sales_order_id: string | null;
    kind: DriverNoticeKind;
    message: string;
    created_by: string | null;
    acknowledged_at: Date | null;
    created_at: Date;
}
