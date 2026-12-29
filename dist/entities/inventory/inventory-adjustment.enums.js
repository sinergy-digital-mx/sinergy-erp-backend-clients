"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.INVENTORY_ADJUSTMENT_BATCH_TAG = exports.INVENTORY_ADJUSTMENT_REASON_LABELS = exports.INVENTORY_ADJUSTMENT_LINE_TYPE_LABELS = exports.INVENTORY_ADJUSTMENT_STATUS_LABELS = exports.InventoryAdjustmentReason = exports.InventoryAdjustmentLineType = exports.InventoryAdjustmentStatus = void 0;
var InventoryAdjustmentStatus;
(function (InventoryAdjustmentStatus) {
    InventoryAdjustmentStatus["DRAFT"] = "draft";
    InventoryAdjustmentStatus["SUBMITTED"] = "submitted";
    InventoryAdjustmentStatus["POSTED"] = "posted";
    InventoryAdjustmentStatus["CANCELLED"] = "cancelled";
})(InventoryAdjustmentStatus || (exports.InventoryAdjustmentStatus = InventoryAdjustmentStatus = {}));
var InventoryAdjustmentLineType;
(function (InventoryAdjustmentLineType) {
    InventoryAdjustmentLineType["RECLASSIFICATION"] = "reclassification";
    InventoryAdjustmentLineType["MANUAL_ENTRY"] = "manual_entry";
})(InventoryAdjustmentLineType || (exports.InventoryAdjustmentLineType = InventoryAdjustmentLineType = {}));
var InventoryAdjustmentReason;
(function (InventoryAdjustmentReason) {
    InventoryAdjustmentReason["CAPTURE_ERROR"] = "capture_error";
    InventoryAdjustmentReason["COUNT_SURPLUS"] = "count_surplus";
    InventoryAdjustmentReason["UNDOCUMENTED_RETURN"] = "undocumented_return";
    InventoryAdjustmentReason["OTHER"] = "other";
})(InventoryAdjustmentReason || (exports.InventoryAdjustmentReason = InventoryAdjustmentReason = {}));
exports.INVENTORY_ADJUSTMENT_STATUS_LABELS = {
    [InventoryAdjustmentStatus.DRAFT]: 'Borrador',
    [InventoryAdjustmentStatus.SUBMITTED]: 'En autorización',
    [InventoryAdjustmentStatus.POSTED]: 'Autorizado',
    [InventoryAdjustmentStatus.CANCELLED]: 'Cancelado',
};
exports.INVENTORY_ADJUSTMENT_LINE_TYPE_LABELS = {
    [InventoryAdjustmentLineType.RECLASSIFICATION]: 'Reclasificación',
    [InventoryAdjustmentLineType.MANUAL_ENTRY]: 'Entrada manual',
};
exports.INVENTORY_ADJUSTMENT_REASON_LABELS = {
    [InventoryAdjustmentReason.CAPTURE_ERROR]: 'Corrección de captura',
    [InventoryAdjustmentReason.COUNT_SURPLUS]: 'Sobrante de conteo',
    [InventoryAdjustmentReason.UNDOCUMENTED_RETURN]: 'Devolución sin documento',
    [InventoryAdjustmentReason.OTHER]: 'Otro',
};
exports.INVENTORY_ADJUSTMENT_BATCH_TAG = 'AJUSTE';
//# sourceMappingURL=inventory-adjustment.enums.js.map