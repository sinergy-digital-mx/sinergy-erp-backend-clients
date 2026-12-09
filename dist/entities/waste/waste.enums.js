"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WASTE_SOURCE_LABELS = exports.WASTE_REASON_LABELS = exports.WasteResolutionStatus = exports.WasteReason = exports.WasteSource = void 0;
var WasteSource;
(function (WasteSource) {
    WasteSource["PURCHASE_RECEIPT"] = "purchase_receipt";
    WasteSource["INVENTORY"] = "inventory";
    WasteSource["RETURN"] = "return";
})(WasteSource || (exports.WasteSource = WasteSource = {}));
var WasteReason;
(function (WasteReason) {
    WasteReason["QUALITY"] = "quality";
    WasteReason["EXPIRATION"] = "expiration";
    WasteReason["DAMAGE"] = "damage";
    WasteReason["RETURN"] = "return";
    WasteReason["OTHER"] = "other";
})(WasteReason || (exports.WasteReason = WasteReason = {}));
var WasteResolutionStatus;
(function (WasteResolutionStatus) {
    WasteResolutionStatus["PENDING"] = "pending";
    WasteResolutionStatus["REPLACED"] = "replaced";
    WasteResolutionStatus["CREDIT_NOTE"] = "credit_note";
    WasteResolutionStatus["ABSORBED"] = "absorbed";
})(WasteResolutionStatus || (exports.WasteResolutionStatus = WasteResolutionStatus = {}));
exports.WASTE_REASON_LABELS = {
    quality: 'Calidad',
    expiration: 'Caducidad',
    damage: 'Maltrato',
    return: 'Devolución',
    other: 'Otro',
};
exports.WASTE_SOURCE_LABELS = {
    purchase_receipt: 'Recepción de compra',
    inventory: 'Inventario',
    return: 'Devolución',
};
//# sourceMappingURL=waste.enums.js.map