export interface SalesOrderRules {
    list_branch: boolean;
    list_scope: boolean;
    list_notes: boolean;
    list_created_time: boolean;
    list_delivery_date: boolean;
    min_order_amount: number | null;
    credit_note_free_amount: number | null;
    allow_zero_quantity: boolean;
    confirm_zero_price: boolean;
    keep_drafts: boolean;
    full_edit: boolean;
    product_history: boolean;
    notify_group_on_change: boolean;
    list_ai: boolean;
    row_colors: boolean;
    customer_products: boolean;
    confirm_to_customer: boolean;
    remissions: boolean;
    notify_group: {
        id: string;
        name: string;
    } | null;
}
export declare function defaultSalesOrderRules(): SalesOrderRules;
export declare function normalizeSalesOrderRules(raw: unknown): SalesOrderRules;
export declare function readSalesOrderRules(fields: unknown): SalesOrderRules;
