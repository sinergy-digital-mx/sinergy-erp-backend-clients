export interface SaleUomPriceOption {
    product_uom_id: string;
    price: string;
    iva_percentage: string;
    ieps_percentage: string;
    [key: string]: unknown;
}
export interface SaleUom {
    id: string;
    product_uom_id: string;
    uom_id: string;
    uom_name: string;
    factor: number;
    is_base: boolean;
    suggested_unit_price: string | null;
    suggested_iva_percentage: string | null;
    suggested_ieps_percentage: string | null;
    pricing_options: SaleUomPriceOption[];
    available_quantity?: string | null;
}
export interface SaleUomSource {
    id: string;
    uom_catalog_id: string;
    uom_name: string;
    factor: number | string | null;
    is_base: boolean;
}
export declare function buildSaleUoms(units: SaleUomSource[], prices: SaleUomPriceOption[]): SaleUom[];
export declare function rowSaleUoms(row: {
    product_uom_id: string;
    pricing_options?: unknown[];
    suggested_unit_price?: string | null;
    suggested_iva_percentage?: string | null;
    suggested_ieps_percentage?: string | null;
    total_available_quantity?: string | null;
    sells_by_measure?: boolean;
}, uoms: SaleUom[]): SaleUom[];
