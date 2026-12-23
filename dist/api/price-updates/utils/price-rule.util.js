"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PLAIN_COST_RULE = void 0;
exports.commercialRound = commercialRound;
exports.priceFromCost = priceFromCost;
exports.fromSource = fromSource;
exports.costOwnerOf = costOwnerOf;
exports.purchaseCostOf = purchaseCostOf;
const unit_amount_util_1 = require("../../../common/utils/unit-amount.util");
exports.PLAIN_COST_RULE = { cost_divisor: 1, rounding: 'none' };
function commercialRound(value) {
    const step = value >= 100 ? 5 : value >= 10 ? 1 : 0.5;
    return (0, unit_amount_util_1.roundUnitAmount)(Math.round(Number((value / step).toFixed(6))) * step);
}
function priceFromCost(cost, marginPercent, rule, uomFactor = 1, baseFactor = 1) {
    const factor = (uomFactor > 0 ? uomFactor : 1) / (baseFactor > 0 ? baseFactor : 1);
    const divisor = rule.cost_divisor > 0 ? rule.cost_divisor : 1;
    const presentation = cost * (1 + marginPercent / 100);
    if (rule.rounding === 'cost_unit') {
        return (0, unit_amount_util_1.roundUnitAmount)((commercialRound(presentation) / divisor) * factor);
    }
    const price = (presentation / divisor) * factor;
    return rule.rounding === 'unit' ? commercialRound(price) : (0, unit_amount_util_1.roundUnitAmount)(price);
}
function fromSource(value, operation, amount) {
    if (operation === 'divide')
        return amount > 0 ? (0, unit_amount_util_1.roundUnitAmount)(value / amount) : (0, unit_amount_util_1.roundUnitAmount)(value);
    if (operation === 'multiply')
        return (0, unit_amount_util_1.roundUnitAmount)(value * amount);
    return (0, unit_amount_util_1.roundUnitAmount)(value + amount);
}
function costOwnerOf(productId, sourceOf) {
    let owner = productId;
    for (let depth = 0; depth < 5; depth += 1) {
        const source = sourceOf(owner);
        if (!source)
            break;
        owner = source.product_id;
    }
    return owner;
}
function purchaseCostOf(productId, live, sourceOf, depth = 0) {
    const source = sourceOf(productId);
    if (!source)
        return live.get(productId) ?? null;
    if (depth >= 5)
        return null;
    const origin = purchaseCostOf(source.product_id, live, sourceOf, depth + 1);
    if (!origin || source.operation === 'add')
        return origin;
    return { cost: fromSource(origin.cost, source.operation, source.value), at: origin.at };
}
//# sourceMappingURL=price-rule.util.js.map