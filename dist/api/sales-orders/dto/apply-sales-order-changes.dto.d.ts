import { CreateSalesOrderLineItemDto } from './create-sales-order.dto';
import { UpdateSalesOrderLineItemDto } from './update-sales-order-line-item.dto';
export declare class ChangedSalesOrderLineDto extends UpdateSalesOrderLineItemDto {
    id: string;
}
export declare class ChangeNoticeGroupDto {
    id: string;
    name?: string;
}
export declare class ApplySalesOrderChangesDto {
    customer_id?: number;
    delivery_document?: 'invoice' | 'remission' | null;
    delivery_payment?: 'cash' | 'transfer' | 'credit' | null;
    expected_delivery_date?: string;
    expected_delivery_time?: string | null;
    notes?: string | null;
    added?: CreateSalesOrderLineItemDto[];
    updated?: ChangedSalesOrderLineDto[];
    removed?: string[];
    notify_group?: ChangeNoticeGroupDto;
}
