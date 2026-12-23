export declare class PriceUpdatePurchaseCost {
    id: string;
    tenant_id: string;
    product_id: string;
    cost: string;
    previous_cost: string | null;
    note: string | null;
    updated_by: string | null;
    updated_at: Date;
}
export declare class PriceUpdatePurchaseCostLog {
    id: string;
    tenant_id: string;
    product_id: string;
    cost: string;
    note: string | null;
    created_by: string | null;
    created_at: Date;
}
