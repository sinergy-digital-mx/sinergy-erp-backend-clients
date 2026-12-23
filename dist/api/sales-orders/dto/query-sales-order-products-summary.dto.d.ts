import { SalesOrderSaleScope } from '../../../entities/sales-orders/sales-order-sale-scope.enum';
export declare class QuerySalesOrderProductsSummaryDto {
    fiscal_configuration_id: string;
    billing_branch_id: string;
    search?: string;
    page?: number;
    limit?: number;
    sale_scope?: SalesOrderSaleScope;
    only_customer_id?: number;
    product_ids?: string[];
}
