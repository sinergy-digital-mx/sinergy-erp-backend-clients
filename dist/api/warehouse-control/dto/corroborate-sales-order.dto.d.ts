export declare class ShortageDecisionDto {
    sales_order_detail_id: string;
    move_all?: boolean;
}
export declare class CorroborateSalesOrderDto {
    notes?: string;
    shortages?: ShortageDecisionDto[];
    backorder_date?: string;
}
