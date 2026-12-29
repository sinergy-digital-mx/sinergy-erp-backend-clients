"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isCostUnitSuspect = exports.marginOver = void 0;
exports.costTrend = costTrend;
exports.unitCost = unitCost;
exports.advisePrice = advisePrice;
const unit_amount_util_1 = require("../../../common/utils/unit-amount.util");
const price_rule_util_1 = require("./price-rule.util");
const EPSILON = 0.0001;
const MAX_CUSHION_PCT = 15;
const pct = (value) => Math.round(value * 10) / 10;
function costTrend(costs) {
    const series = costs.filter((cost, index) => cost > 0 && (index === 0 || Math.abs(cost - costs[index - 1]) > EPSILON));
    if (costs.length < 2)
        return { trend: 'unknown', change_pct: null, streak: 0 };
    if (series.length < 2)
        return { trend: 'stable', change_pct: 0, streak: 0 };
    const up = series[0] > series[1];
    let streak = 0;
    while (streak + 1 < series.length && series[streak] > series[streak + 1] === up)
        streak += 1;
    return { trend: up ? 'up' : 'down', change_pct: pct((series[0] / series[1] - 1) * 100), streak };
}
function unitCost(cost, rule, uomFactor, baseFactor) {
    const factor = (uomFactor > 0 ? uomFactor : 1) / (baseFactor > 0 ? baseFactor : 1);
    return (0, unit_amount_util_1.roundUnitAmount)((cost / (rule.cost_divisor > 0 ? rule.cost_divisor : 1)) * factor);
}
const marginOver = (price, cost) => cost && cost > 0 ? pct((price / cost - 1) * 100) : null;
exports.marginOver = marginOver;
const isCostUnitSuspect = (price, cost) => !!price && !!cost && cost > price * 2.5;
exports.isCostUnitSuspect = isCostUnitSuspect;
function advisePrice(input) {
    if (!(input.cost > 0))
        return null;
    if ((0, exports.isCostUnitSuspect)(input.current_price, unitCost(input.cost, input.rule, input.uom_factor, input.base_factor)))
        return null;
    const chosen = chooseMargin(input);
    if (!chosen)
        return null;
    const priceAt = (cost) => {
        const price = (0, price_rule_util_1.priceFromCost)(cost, chosen.margin, input.rule, input.uom_factor, input.base_factor);
        return input.rule.rounding === 'none' ? (0, price_rule_util_1.commercialRound)(price) : price;
    };
    const cushion = input.trend.trend === 'up' ? Math.min(input.trend.change_pct ?? 0, MAX_CUSHION_PCT) : 0;
    const price = chosen.basis === 'current' ? input.current_price : priceAt(input.cost);
    return {
        price,
        margin_percent: pct(chosen.margin),
        basis: chosen.basis,
        if_keeps_rising: cushion > 0 ? Math.max(price, priceAt(input.cost * (1 + cushion / 100))) : null,
    };
}
function chooseMargin(input) {
    if (input.requested_margin != null)
        return { margin: input.requested_margin, basis: 'requested' };
    if (input.product_margin != null)
        return { margin: input.product_margin, basis: 'product' };
    if (input.list_margin != null)
        return { margin: input.list_margin, basis: 'list' };
    const implied = (cost) => (input.current_price / unitCost(cost, input.rule, input.uom_factor, input.base_factor) - 1) * 100;
    const hasPrice = (input.current_price ?? 0) > 0;
    if (hasPrice && (input.previous_cost ?? 0) > 0) {
        const margin = implied(input.previous_cost);
        if (margin > 0)
            return { margin, basis: 'previous_cost' };
    }
    if (input.target_margin != null)
        return { margin: input.target_margin, basis: 'target' };
    if (hasPrice) {
        const margin = implied(input.cost);
        if (margin > 0)
            return { margin, basis: 'current' };
    }
    return null;
}
//# sourceMappingURL=price-advice.util.js.map