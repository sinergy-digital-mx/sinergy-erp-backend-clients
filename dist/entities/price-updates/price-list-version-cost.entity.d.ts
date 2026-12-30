export declare class PriceListVersionCost {
    id: string;
    version_id: string;
    product_id: string;
    cost_1: string | null;
    cost_2: string | null;
    average_cost: string | null;
    average_is_manual: boolean;
    previous_average_cost: string | null;
    purchase_1_folio: string | null;
    purchase_1_at: string | null;
    purchase_2_folio: string | null;
    purchase_2_at: string | null;
    note: string | null;
    purchase_cost: string | null;
    purchase_cost_at: Date | null;
    is_reference: boolean;
    updated_at: Date;
}
