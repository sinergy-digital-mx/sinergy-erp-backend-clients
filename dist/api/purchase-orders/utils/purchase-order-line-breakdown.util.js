"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.roundPoMoney = roundPoMoney;
exports.roundPoUnitCost = roundPoUnitCost;
exports.computeRequestedLineBreakdown = computeRequestedLineBreakdown;
exports.computeReceivedTotals = computeReceivedTotals;
exports.computeStoredReceivedTotals = computeStoredReceivedTotals;
exports.computeReceivedLineBreakdown = computeReceivedLineBreakdown;
const unit_amount_util_1 = require("../../../common/utils/unit-amount.util");
function roundPoMoney(value) {
    return Math.round((Number(value) || 0) * 100) / 100;
}
function roundPoUnitCost(value) {
    return (0, unit_amount_util_1.roundUnitAmount)(value);
}
function computeRequestedLineBreakdown(quantity, unitTotal, ivaPercentage, iepsPercentage) {
    const qty = Number(quantity) || 0;
    const unit = roundPoUnitCost(unitTotal);
    const ivaPct = Number(ivaPercentage) || 0;
    const iepsPct = Number(iepsPercentage) || 0;
    const line_subtotal = roundPoMoney(qty * unit);
    const line_iva = roundPoMoney((line_subtotal * ivaPct) / 100);
    const line_ieps = roundPoMoney((line_subtotal * iepsPct) / 100);
    const line_total = roundPoMoney(line_subtotal + line_iva + line_ieps);
    const iva_unit = qty > 0 ? roundPoMoney(line_iva / qty) : 0;
    const ieps_unit = qty > 0 ? roundPoMoney(line_ieps / qty) : 0;
    return { line_subtotal, line_iva, line_ieps, line_total, iva_unit, ieps_unit };
}
function computeReceivedTotals(lines) {
    let subtotal = 0;
    let iva = 0;
    let ieps = 0;
    for (const line of lines) {
        const quantity = Number(line.quantity) || 0;
        if (quantity <= 0)
            continue;
        const ivaPercentage = Number(line.iva_percentage) || 0;
        const iepsPercentage = Number(line.ieps_percentage) || 0;
        const amounts = computeReceivedLineBreakdown(quantity, line.unit_total, ivaPercentage, iepsPercentage);
        subtotal += amounts.received_line_subtotal;
        iva += ivaPercentage ? amounts.received_line_iva : roundPoMoney(quantity * (Number(line.iva_unit) || 0));
        ieps += iepsPercentage ? amounts.received_line_ieps : roundPoMoney(quantity * (Number(line.ieps_unit) || 0));
    }
    return {
        subtotal: roundPoMoney(subtotal),
        iva: roundPoMoney(iva),
        ieps: roundPoMoney(ieps),
        total: roundPoMoney(subtotal + iva + ieps),
    };
}
function computeStoredReceivedTotals(lines) {
    return computeReceivedTotals(lines.map((line) => ({
        quantity: Number(line.received_original_quantity) || 0,
        unit_total: Number(line.received_original_unit_total) || 0,
        iva_percentage: line.received_original_iva_percentage,
        iva_unit: line.received_original_iva_unit,
        ieps_percentage: line.received_original_ieps_percentage,
        ieps_unit: line.received_original_ieps_unit,
    })));
}
function computeReceivedLineBreakdown(quantity, unitTotal, ivaPercentage, iepsPercentage) {
    const requested = computeRequestedLineBreakdown(quantity, unitTotal, ivaPercentage, iepsPercentage);
    return {
        received_line_subtotal: requested.line_subtotal,
        received_line_iva: requested.line_iva,
        received_line_ieps: requested.line_ieps,
        received_line_total: requested.line_total,
    };
}
//# sourceMappingURL=purchase-order-line-breakdown.util.js.map