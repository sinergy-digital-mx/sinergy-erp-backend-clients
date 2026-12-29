"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.roundAdjustmentQty = roundAdjustmentQty;
exports.roundAdjustmentMoney = roundAdjustmentMoney;
exports.computeReclassifiedUnitCost = computeReclassifiedUnitCost;
function roundAdjustmentQty(value) {
    return parseFloat((Number.isFinite(value) ? value : 0).toFixed(3));
}
function roundAdjustmentMoney(value) {
    return parseFloat((Number.isFinite(value) ? value : 0).toFixed(4));
}
function computeReclassifiedUnitCost(sourceUnitCost, sourceQuantity, destinationQuantity) {
    if (sourceUnitCost == null || !Number.isFinite(sourceUnitCost)) {
        return null;
    }
    if (!(sourceQuantity > 0) || !(destinationQuantity > 0)) {
        return null;
    }
    return roundAdjustmentMoney((sourceUnitCost * sourceQuantity) / destinationQuantity);
}
//# sourceMappingURL=inventory-adjustment.util.js.map