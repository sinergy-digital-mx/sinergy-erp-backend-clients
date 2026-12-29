import { InventoryAdjustmentLineType, InventoryAdjustmentReason, InventoryAdjustmentStatus } from '../../../entities/inventory/inventory-adjustment.enums';
export declare class CreateInventoryAdjustmentDto {
    warehouse_id: string;
    notes?: string;
}
export declare class UpdateInventoryAdjustmentDto {
    notes?: string | null;
}
export declare class InventoryAdjustmentLineDto {
    line_type: InventoryAdjustmentLineType;
    reason: InventoryAdjustmentReason;
    notes?: string | null;
    source_batch_id?: string | null;
    source_quantity?: number | null;
    product_id: string;
    uom_id?: string | null;
    quantity: number;
    unit_cost_mxn?: number | null;
}
export declare class InventoryAdjustmentActionDto {
    notes?: string;
}
export declare class RejectInventoryAdjustmentDto {
    reason: string;
}
export declare class QueryInventoryAdjustmentDto {
    search?: string;
    status?: InventoryAdjustmentStatus;
    warehouse_id?: string;
    billing_branch_id?: string;
    fiscal_configuration_id?: string;
    batch_id?: string;
    created_from?: string;
    created_to?: string;
    page?: number;
    limit?: number;
}
export declare class InventoryAdjustmentProductLookupDto {
    search?: string;
}
export declare class InventoryAdjustmentBatchLookupDto {
    warehouse_id: string;
    search?: string;
}
export declare class InventoryAdjustmentSummaryQueryDto {
    months?: number;
    fiscal_configuration_id?: string;
}
export declare const ADJUSTMENT_EVIDENCE_MIME_TYPES: string[];
export declare const ADJUSTMENT_EVIDENCE_MAX_BYTES: number;
