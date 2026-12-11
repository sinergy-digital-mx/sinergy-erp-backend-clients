export declare class CreateProductPriceDto {
    price_list_id: string;
    product_uom_id: string;
    price: number;
    currency?: 'MXN' | 'USD';
    iva_percentage: number;
    ieps_percentage: number;
}
