import { DataSource } from 'typeorm';
export interface ProductDuplicateResult {
    product_id: string;
    source_product_id: string;
    source_deactivated: boolean;
    source_kept_active_reason: string | null;
}
export declare class ProductDuplicateService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    duplicate(sourceId: string, rawSku: string, tenantId: string): Promise<ProductDuplicateResult>;
    private copyRows;
    private keepActiveReason;
}
