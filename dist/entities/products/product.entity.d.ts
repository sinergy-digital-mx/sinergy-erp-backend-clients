import { RBACTenant } from '../rbac/tenant.entity';
import { Category } from '../categories/category.entity';
import { Subcategory } from '../categories/subcategory.entity';
import { ProductItemKind } from './product-item-kind.enum';
export declare class Product {
    id: string;
    tenant: RBACTenant;
    tenant_id: string;
    sku: string;
    external_sku: string | null;
    name: string;
    description: string;
    photo: string | null;
    is_active: boolean;
    is_special_order: boolean;
    item_kind: ProductItemKind;
    category: Category | null;
    category_id: string | null;
    subcategory: Subcategory | null;
    subcategory_id: string | null;
    sat_clave: string | null;
    invoice_description: string | null;
    sells_by_measure: boolean;
    sells_by_weight: boolean;
    measure_options: number[] | null;
    target_margin_percent: number | null;
    created_at: Date;
    updated_at: Date;
}
