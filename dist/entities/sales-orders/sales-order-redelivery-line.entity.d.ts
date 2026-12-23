import { SalesOrderRedelivery } from './sales-order-redelivery.entity';
export declare class SalesOrderRedeliveryLine {
    id: string;
    redelivery: SalesOrderRedelivery;
    redelivery_id: string;
    sales_order_detail_id: string;
    quantity: number;
    quantity_base: number;
    missing_quantity: number;
    missing_quantity_base: number;
    reason: string | null;
}
