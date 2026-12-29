export declare enum InventoryAdjustmentStatus {
    DRAFT = "draft",
    SUBMITTED = "submitted",
    POSTED = "posted",
    CANCELLED = "cancelled"
}
export declare enum InventoryAdjustmentLineType {
    RECLASSIFICATION = "reclassification",
    MANUAL_ENTRY = "manual_entry"
}
export declare enum InventoryAdjustmentReason {
    CAPTURE_ERROR = "capture_error",
    COUNT_SURPLUS = "count_surplus",
    UNDOCUMENTED_RETURN = "undocumented_return",
    OTHER = "other"
}
export declare const INVENTORY_ADJUSTMENT_STATUS_LABELS: Record<InventoryAdjustmentStatus, string>;
export declare const INVENTORY_ADJUSTMENT_LINE_TYPE_LABELS: Record<InventoryAdjustmentLineType, string>;
export declare const INVENTORY_ADJUSTMENT_REASON_LABELS: Record<InventoryAdjustmentReason, string>;
export declare const INVENTORY_ADJUSTMENT_BATCH_TAG = "AJUSTE";
