export declare const WEEKS_PER_MONTH: number;
export type ConsumptionDueStatus = 'overdue' | 'soon' | 'scheduled';
export interface ConsumptionInput {
    periodQuantity: number;
    purchaseDays: number;
    firstPurchaseAt: Date | null;
    lastPurchaseAt: Date | null;
    weeks: number;
    now: Date;
}
export interface ConsumptionEstimate {
    weekly_avg: number;
    monthly_avg: number;
    avg_quantity_per_purchase: number;
    avg_days_between: number | null;
    purchases_per_week: number;
    next_order_at: string | null;
    expected_quantity: number | null;
    days_until_next: number | null;
    due_status: ConsumptionDueStatus | null;
}
export declare function estimateConsumption(input: ConsumptionInput): ConsumptionEstimate;
