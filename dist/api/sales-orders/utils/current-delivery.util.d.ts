import { EntityManager } from 'typeorm';
import { SalesOrderRedelivery } from '../../../entities/sales-orders/sales-order-redelivery.entity';
import type { SalesOrderRedeliveryLine } from '../../../entities/sales-orders/sales-order-redelivery-line.entity';
type DetailQuantities = {
    id: string;
    quantity: number | string;
    quantity_base_uom: number | string;
};
export declare function deliveryFolio<T extends string | null>(folio: T, number?: number | null): T;
export declare function applyRedelivery<T extends DetailQuantities>(details: T[], redelivery?: {
    lines?: Pick<SalesOrderRedeliveryLine, 'sales_order_detail_id' | 'quantity' | 'quantity_base'>[];
} | null): T[];
export declare function openRedelivery(manager: EntityManager, salesOrderId: string): Promise<SalesOrderRedelivery | null>;
export declare function openRedeliveriesByOrder(manager: EntityManager, salesOrderIds: string[]): Promise<Map<string, SalesOrderRedelivery>>;
export declare function redeliveriesById(manager: EntityManager, ids: Array<string | null | undefined>): Promise<Map<string, SalesOrderRedelivery>>;
export {};
