export declare class PriceUpdateProductRule {
    id: string;
    tenant_id: string;
    product_id: string;
    cost_unit: string | null;
    cost_divisor: string;
    rounding: string;
    margins: Record<string, number> | null;
    mirrors: Record<string, string> | null;
    source_product_id: string | null;
    source_operation: string | null;
    source_value: string | null;
    updated_at: Date;
}
