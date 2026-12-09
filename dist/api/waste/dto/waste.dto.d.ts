import { WasteReason, WasteResolutionStatus, WasteSource } from '../../../entities/waste/waste.enums';
export declare class CreateWasteDto {
    inventory_batch_id: string;
    quantity: number;
    reason: WasteReason;
    source?: WasteSource.INVENTORY | WasteSource.RETURN;
    notes?: string | null;
    evidence_url?: string | null;
    claim_vendor?: boolean;
}
export declare class UpdateWasteResolutionDto {
    resolution_status: WasteResolutionStatus;
    resolution_date?: string;
    resolution_notes?: string | null;
}
export declare class WasteListQueryDto {
    from?: string;
    to?: string;
    source?: WasteSource;
    reason?: WasteReason;
    resolution_status?: WasteResolutionStatus;
    warehouse_id?: string;
    product_id?: string;
    search?: string;
    page?: number;
    limit?: number;
}
export declare class WasteReportQueryDto {
    from?: string;
    to?: string;
    warehouse_id?: string;
}
