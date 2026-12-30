import { DataSource } from 'typeorm';
export interface ProductMovement {
    id: string;
    folio: string;
    date: Date;
    party: string;
    status: string;
    quantity: number;
    uom: string;
    unit_price: number;
    currency: string;
}
export interface ProductMovementHistory {
    customer: ProductMovement[];
    sales: ProductMovement[];
    purchases: ProductMovement[] | null;
}
export interface CustomerProductPurchase {
    date: Date;
    folio: string;
    quantity: number;
    uom: string;
    unit_price: number;
    currency: string;
}
export declare class ProductMovementHistoryService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    find(tenantId: string, productId: string, options: {
        customerId?: number | null;
        excludeOrderId?: string | null;
        includePurchases: boolean;
    }): Promise<ProductMovementHistory>;
    customerPurchases(tenantId: string, productId: string, customerId: number): Promise<CustomerProductPurchase[]>;
    private sales;
    private purchases;
}
