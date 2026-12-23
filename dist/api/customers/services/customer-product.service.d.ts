import { Repository } from 'typeorm';
import { CustomerProduct } from '../../../entities/customers/customer-product.entity';
import { Customer } from '../../../entities/customers/customer.entity';
import { Product } from '../../../entities/products/product.entity';
export interface CustomerProductView {
    product_id: string;
    name: string;
    sku: string | null;
    is_active: boolean;
}
export declare class CustomerProductService {
    private readonly links;
    private readonly customers;
    private readonly products;
    constructor(links: Repository<CustomerProduct>, customers: Repository<Customer>, products: Repository<Product>);
    list(tenantId: string, customerId: number): Promise<{
        products: CustomerProductView[];
    }>;
    replace(tenantId: string, customerId: number, userId: string, productIds: string[]): Promise<{
        products: CustomerProductView[];
    }>;
    productIds(tenantId: string, customerId: number): Promise<string[]>;
    private requireCustomer;
}
