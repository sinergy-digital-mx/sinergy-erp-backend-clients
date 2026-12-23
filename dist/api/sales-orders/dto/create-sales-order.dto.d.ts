export declare class CreateSalesOrderLineItemDto {
    product_id: string;
    product_uom_id: string;
    quantity: number;
    unit_price: number;
    discount_percentage?: number;
    discount_unit?: number;
    product_discount_id?: string;
    custom_description?: string;
    measure?: number;
    freight_list_id?: string;
    notes?: string;
    iva_percentage?: number;
    ieps_percentage?: number;
}
export declare class CreateSalesOrderDto {
    fiscal_configuration_id: string;
    billing_branch_id?: string;
    warehouse_id?: string;
    customer_id?: number;
    expected_delivery_date?: string;
    expected_delivery_time?: string | null;
    sales_order_type?: 'POS' | 'MANUAL';
    currency?: 'MXN' | 'USD';
    seller_user_id?: string;
    assigned_seller_user_id?: string;
    pos_daily_shift_id?: string;
    fiscal_razon_social?: string;
    payment_status?: string;
    notes?: string;
    walk_in_name?: string;
    walk_in_rfc?: string;
    requires_selection_assembly?: boolean;
    for_shipping?: boolean;
    sale_scope?: 'inventory' | 'services' | 'combined';
    global_discount_id?: string;
    created_with_ai?: boolean;
    line_items: CreateSalesOrderLineItemDto[];
}
