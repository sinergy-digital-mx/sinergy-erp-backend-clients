import { DataSource, EntityManager } from 'typeorm';
export interface ProductUsageSource {
    key: string;
    label: string;
    count: number;
}
export interface ProductUsage {
    total: number;
    sources: ProductUsageSource[];
}
type Queryable = DataSource | EntityManager;
export declare class ProductUsageService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    getProductUsage(productId: string, db?: Queryable): Promise<ProductUsage>;
    getProductUomUsage(row: {
        id: string;
        product_id: string;
        uom_catalog_id: string;
    }, db?: Queryable): Promise<ProductUsage>;
    describe(usage: ProductUsage): string;
    private toSource;
    private summarize;
    private count;
}
export {};
