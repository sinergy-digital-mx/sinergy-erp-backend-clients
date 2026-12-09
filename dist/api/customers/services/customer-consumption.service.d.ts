import { Repository } from 'typeorm';
import { Customer } from '../../../entities/customers/customer.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { Product } from '../../../entities/products/product.entity';
import { ProductUoM } from '../../../entities/products/product-uom.entity';
import { QueryCustomerConsumptionDto } from '../dto/query-customer-consumption.dto';
export declare class CustomerConsumptionService {
    private readonly customerRepo;
    private readonly soRepo;
    private readonly productRepo;
    private readonly productUomRepo;
    constructor(customerRepo: Repository<Customer>, soRepo: Repository<SalesOrder>, productRepo: Repository<Product>, productUomRepo: Repository<ProductUoM>);
    getConsumption(customerId: number, tenantId: string, query?: QueryCustomerConsumptionDto): Promise<{
        customer_id: number;
        weeks: 8 | 12 | 26;
        from: string;
        to: string;
        products_count: number;
        overdue_count: number;
        soon_count: number;
        items: {
            weekly_avg: number;
            monthly_avg: number;
            avg_quantity_per_purchase: number;
            avg_days_between: number | null;
            purchases_per_week: number;
            next_order_at: string | null;
            expected_quantity: number | null;
            days_until_next: number | null;
            due_status: import("../utils/customer-consumption.util").ConsumptionDueStatus | null;
            product_id: string;
            name: string | null;
            sku: string | null;
            unit: string | null;
            period_quantity: number;
            period_amount: number;
            period_orders: number;
            purchase_days: number;
            last_purchased_at: string | null;
        }[];
    }>;
    private loadProducts;
    private loadBaseUnits;
}
