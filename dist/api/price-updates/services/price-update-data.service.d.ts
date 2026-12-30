import { DataSource, EntityManager } from 'typeorm';
export declare const UOMS_PER_PRODUCT = 2;
export interface PriceListView {
    id: string;
    name: string;
    list_number: number | null;
    margin_percent: number | null;
    label: string;
    is_active: boolean;
    fiscal_configuration_id: string | null;
    razon_social: string | null;
}
export interface ProductUomView {
    id: string;
    name: string;
    factor: number;
    is_base: boolean;
}
export interface PurchaseCost {
    product_id: string;
    folio: string;
    purchased_at: string;
    base_cost: number;
}
type Queryable = DataSource | EntityManager;
export declare class PriceUpdateDataService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    loadLists(tenantId: string, options?: {
        ids?: string[] | null;
        activeOnly?: boolean;
    }, db?: Queryable): Promise<PriceListView[]>;
    countPricedProducts(tenantId: string): Promise<Map<string, number>>;
    loadPurchaseCosts(tenantId: string, db?: Queryable): Promise<Map<string, {
        cost: number;
        at: Date;
        note: string | null;
    }>>;
    loadUoms(productIds: string[], db?: Queryable): Promise<Map<string, ProductUomView[]>>;
    loadPurchases(tenantId: string, productIds: string[] | null, db?: Queryable): Promise<Map<string, PurchaseCost[]>>;
}
export declare function compareLists(a: PriceListView, b: PriceListView): number;
export declare function sortUoms(uoms: ProductUomView[]): ProductUomView[];
export declare function asDateText(value: Date | string | null): string;
export {};
