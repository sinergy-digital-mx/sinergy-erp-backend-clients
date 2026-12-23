export declare class InventorySummaryFilterDto {
    product_ids?: string[];
    search?: string;
    fiscal_configuration_id?: string;
    billing_branch_id?: string;
    warehouse_id?: string;
    product_id?: string;
    category_id?: string;
    only_available?: boolean;
    include_unstocked?: boolean;
    page?: number;
    limit?: number;
    sort_by?: string;
    sort_order?: 'ASC' | 'DESC';
}
