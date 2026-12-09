export declare enum WasteSource {
    PURCHASE_RECEIPT = "purchase_receipt",
    INVENTORY = "inventory",
    RETURN = "return"
}
export declare enum WasteReason {
    QUALITY = "quality",
    EXPIRATION = "expiration",
    DAMAGE = "damage",
    RETURN = "return",
    OTHER = "other"
}
export declare enum WasteResolutionStatus {
    PENDING = "pending",
    REPLACED = "replaced",
    CREDIT_NOTE = "credit_note",
    ABSORBED = "absorbed"
}
export declare const WASTE_REASON_LABELS: Record<WasteReason, string>;
export declare const WASTE_SOURCE_LABELS: Record<WasteSource, string>;
