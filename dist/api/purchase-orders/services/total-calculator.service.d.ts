import { ReceivedItemDto } from '../dto/receive-purchase-order.dto';
import { computeReceivedTotals } from '../utils/purchase-order-line-breakdown.util';
export declare class TotalCalculatorService {
    private getEffectiveQuantity;
    calculateReceivedTotals(items: ReceivedItemDto[]): ReturnType<typeof computeReceivedTotals>;
    calculateReceivedSubtotal(items: ReceivedItemDto[]): number;
    calculateReceivedIvaTotal(items: ReceivedItemDto[]): number;
    calculateReceivedIepsTotal(items: ReceivedItemDto[]): number;
    calculateReceivedTotal(items: ReceivedItemDto[]): number;
}
