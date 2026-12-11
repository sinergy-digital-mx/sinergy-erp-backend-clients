export declare const PLANNER_TIME_ZONE = "America/Tijuana";
export declare const PLANNER_ELIGIBLE_STATUSES: readonly ["Creada", "Reservada", "En Selección", "Lista para entrega", "Lista para envío", "En cola", "En Camino", "En camión"];
export interface PlannerCard {
    sales_order_id: string;
    folio: string;
    customer_id: number;
    customer_name: string;
    city: string | null;
    general_status: string;
    tentative_date: string | null;
    route_code: string | null;
    route_name: string | null;
    sort_order: number | null;
    planned_date: string | null;
    has_placement: boolean;
    planner_shipment_id: string | null;
    invoice?: PlannerInvoiceSummary | null;
    delivery_time?: string | null;
    stock_short?: boolean;
}
export interface PlannerInvoiceSummary {
    series: string | null;
    folio: string | null;
    uuid: string | null;
    total: number;
    currency: string;
    stamped_at: string | null;
    receptor: string | null;
    count: number;
}
export interface PlannerShipmentCard {
    id: string;
    planned_date: string;
    name: string | null;
    sort_order: number;
    billing_branch_id: string | null;
    truck_id: string | null;
    truck_name: string | null;
    truck_label?: string | null;
    driver_id: string | null;
    driver_name: string | null;
    driver_short?: string | null;
    shipping_id: string | null;
    shipping_status: string | null;
    shipping_folio?: string | null;
}
export interface PlannerWeekBucket {
    week_start: string;
    week_end: string;
    outside_count: number;
    unscheduled: PlannerCard[];
    days: {
        date: string;
        items: PlannerCard[];
        shipments?: PlannerShipmentCard[];
    }[];
    shipments_enabled?: boolean;
}
export declare function isRealIsoDate(value: string): boolean;
export declare function addIsoDays(iso: string, days: number): string;
export declare function mondayOf(iso: string): string;
export declare function todayInTimeZone(now: Date, timeZone?: string): string;
export declare function weekDaysFrom(anchorIso: string): string[];
export declare function bucketPlannerWeek(rows: PlannerCard[], days: string[]): PlannerWeekBucket;
