import { ProductItemKind } from '../../../entities/products/product-item-kind.enum';
export declare class CreateProductDto {
    sku?: string;
    external_sku?: string;
    name: string;
    description?: string;
    sat_clave?: string;
    sat_code?: string;
    category_id?: string;
    subcategory_id?: string;
    item_kind?: ProductItemKind;
    is_special_order?: boolean;
    invoice_description?: string | null;
    base_uom_catalog_id?: string;
    sells_by_measure?: boolean;
    measure_options?: number[];
    base_uom_id?: string;
}
