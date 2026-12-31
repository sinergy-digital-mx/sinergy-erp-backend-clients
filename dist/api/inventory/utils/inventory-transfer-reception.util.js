"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.roundTransferQty = roundTransferQty;
exports.quantitiesMatch = quantitiesMatch;
exports.receptionShortage = receptionShortage;
exports.receptionStatus = receptionStatus;
exports.transferNeedsShipping = transferNeedsShipping;
exports.receptionQuantityError = receptionQuantityError;
const inventory_transfer_status_enum_1 = require("../../../entities/inventory/inventory-transfer-status.enum");
const QTY_EPSILON = 0.0005;
function roundTransferQty(value) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed))
        return 0;
    return parseFloat(parsed.toFixed(3));
}
function quantitiesMatch(shipped, received) {
    return Math.abs(roundTransferQty(shipped) - roundTransferQty(received)) <= QTY_EPSILON;
}
function receptionShortage(shipped, received) {
    if (quantitiesMatch(shipped, received))
        return 0;
    return Math.max(0, roundTransferQty(roundTransferQty(shipped) - roundTransferQty(received)));
}
function receptionStatus(lines) {
    const same = lines.every((line) => quantitiesMatch(line.shipped, line.received));
    return same
        ? inventory_transfer_status_enum_1.InventoryTransferStatus.RECEIVED
        : inventory_transfer_status_enum_1.InventoryTransferStatus.RECEIVED_WITH_DIFFERENCE;
}
function transferNeedsShipping(sourceBranchId, destinationBranchId) {
    if (!sourceBranchId || !destinationBranchId)
        return true;
    return sourceBranchId !== destinationBranchId;
}
function receptionQuantityError(shipped, received) {
    if (!Number.isFinite(received) || received < -QTY_EPSILON) {
        return 'La cantidad recibida no puede ser negativa';
    }
    if (roundTransferQty(received) - roundTransferQty(shipped) > QTY_EPSILON) {
        return 'No se puede recibir más de lo enviado';
    }
    return null;
}
//# sourceMappingURL=inventory-transfer-reception.util.js.map