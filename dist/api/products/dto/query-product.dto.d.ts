import { ProductItemKind } from '../../../entities/products/product-item-kind.enum';
export declare class QueryProductDto {
    page?: number;
    limit?: number;
    search?: string;
    sku?: string;
    external_sku?: string;
    name?: string;
    category_id?: string;
    subcategory_id?: string;
    is_active?: boolean;
    item_kind?: ProductItemKind;
    weigh?: 'yes' | 'no';
}
