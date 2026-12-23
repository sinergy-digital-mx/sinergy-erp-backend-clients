export declare class CreateQuotationLineItemDto {
    product_id: string;
    product_uom_id: string;
    quantity: number;
    measure?: number;
    freight_list_id?: string;
    unit_price: number;
    discount_percentage?: number;
    product_discount_id?: string;
    iva_percentage?: number;
    ieps_percentage?: number;
    notes?: string;
}
export declare class CreateQuotationDto {
    fiscal_configuration_id: string;
    billing_branch_id?: string;
    warehouse_id?: string;
    customer_id?: number;
    expected_delivery_date: string;
    quotation_type?: 'POS' | 'MANUAL';
    seller_user_id?: string;
    assigned_seller_user_id?: string;
    fiscal_razon_social?: string;
    walk_in_name?: string;
    notes?: string;
    global_discount_id?: string;
    advance_amount?: number;
    advance_uso_cfdi?: string;
    advance_metodo_pago?: 'PUE' | 'PPD';
    advance_case?: 'unknown' | 'products';
    advance_stamp_environment?: 'demo' | 'production';
    advance_forma_pago?: '01' | '02' | '03' | '04' | '28';
    advance_iva_percentage?: number;
    line_items: CreateQuotationLineItemDto[];
}
