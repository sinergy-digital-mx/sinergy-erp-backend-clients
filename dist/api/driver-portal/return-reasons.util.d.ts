import type { StopDeliveryReason } from '../../entities/logistics/shipping-stop.entity';
import { SalesOrderDetail } from '../../entities/sales-orders/sales-order-detail.entity';
import { ReportDeliveryDto } from './dto/report-delivery.dto';
export interface ReturnReason {
    reason: StopDeliveryReason;
    notes: string | null;
}
export declare function resolveReturnReasons(dto: ReportDeliveryDto, details: Pick<SalesOrderDetail, 'id' | 'quantity' | 'product'>[], delivered: Map<string, number>): Map<string, ReturnReason>;
