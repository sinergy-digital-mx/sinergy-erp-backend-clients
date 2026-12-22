"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.meanCost = meanCost;
exports.automaticBaseCost = automaticBaseCost;
exports.priceFromMargin = priceFromMargin;
exports.priceListLabel = priceListLabel;
exports.isManualPrice = isManualPrice;
const unit_amount_util_1 = require("../../../common/utils/unit-amount.util");
function meanCost(costs) {
    const values = costs.filter((value) => typeof value === 'number' && Number.isFinite(value));
    if (!values.length)
        return null;
    return (0, unit_amount_util_1.roundUnitAmount)(values.reduce((sum, value) => sum + value, 0) / values.length);
}
function automaticBaseCost(previousBase, lastCost, priorCost) {
    return previousBase ?? lastCost ?? priorCost;
}
function priceFromMargin(averageCost, marginPercent, uomFactor, baseFactor) {
    const base = baseFactor > 0 ? baseFactor : 1;
    const factor = (uomFactor > 0 ? uomFactor : 1) / base;
    return (0, unit_amount_util_1.roundUnitAmount)(averageCost * factor * (1 + marginPercent / 100));
}
function priceListLabel(listNumber, name) {
    if (listNumber != null && Number.isFinite(listNumber)) {
        return `L${listNumber}`;
    }
    const trimmed = name.trim();
    if (trimmed.length <= 8)
        return trimmed;
    const words = trimmed
        .split(/\s+/)
        .filter((word) => !LABEL_STOPWORDS.has(word.toLowerCase()));
    if (words.length === 1 && words[0].length <= 10)
        return words[0];
    if (words.length > 1) {
        return words
            .slice(0, 4)
            .map((word) => word[0].toUpperCase())
            .join('');
    }
    return `${trimmed.slice(0, 7)}…`;
}
const LABEL_STOPWORDS = new Set(['precio', 'precios', 'lista', 'listas', 'de', 'del', 'la', 'el', 'los', 'las']);
function isManualPrice(price, calculated) {
    if (price == null || calculated == null)
        return false;
    return Math.abs(price - calculated) > 0.0001;
}
//# sourceMappingURL=price-update.util.js.map