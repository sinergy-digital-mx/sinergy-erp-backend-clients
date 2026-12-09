import { ReceiptService } from '../services/receipt.service';
import { ReceivePurchaseOrderDto } from '../dto';
export declare class ReceiptController {
    private readonly receiptService;
    constructor(receiptService: ReceiptService);
    receive(id: string, dto: ReceivePurchaseOrderDto, req: any): Promise<import("../../../entities/purchase-orders").PurchaseOrderBatch>;
    receptions(id: string, req: any): Promise<{
        receptions: {
            id: string;
            reception_number: number;
            reception_type: import("../../../entities/purchase-orders/purchase-order-reception.entity").PurchaseOrderReceptionType;
            shortage_reason: string | null;
            notes: string | null;
            total_received: number;
            total_rejected: number;
            total_shortage: number;
            lines: import("../../../entities/purchase-orders/purchase-order-reception.entity").PurchaseOrderReceptionLine[];
            created_at: Date;
            created_by: string | null;
            created_by_name: string | null;
        }[];
        waste: import("../../waste/waste.service").WasteRow[];
    }>;
}
