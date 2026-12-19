export declare class CreatePriceListDto {
    name: string;
    list_number?: number | null;
    margin_percent?: number | null;
    description?: string;
    is_margin_default?: boolean;
    fiscal_configuration_id?: string | null;
    billing_branch_id?: string | null;
}
export declare class DuplicatePriceListDto {
    name: string;
    fiscal_configuration_id?: string | null;
    billing_branch_id?: string | null;
}
