import { SalesOrderRedeliveryLine } from './sales-order-redelivery-line.entity';
export type SalesOrderRedeliveryStatus = 'open' | 'done' | 'cancelled';
export declare class SalesOrderRedelivery {
    id: string;
    tenant_id: string;
    sales_order_id: string;
    number: number;
    status: SalesOrderRedeliveryStatus;
    source_shipping_stop_id: string | null;
    created_by: string | null;
    created_at: Date;
    closed_at: Date | null;
    lines: SalesOrderRedeliveryLine[];
}
