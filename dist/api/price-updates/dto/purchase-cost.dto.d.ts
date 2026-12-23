export declare const PURCHASE_COST_FILTERS: readonly ["all", "recent", "up", "down", "missing"];
export type PurchaseCostFilter = (typeof PURCHASE_COST_FILTERS)[number];
export declare class QueryPurchaseCostsDto {
    page?: number;
    limit?: number;
    search?: string;
    filter?: PurchaseCostFilter;
}
export declare class SavePurchaseCostDto {
    cost: number;
    note?: string | null;
}
