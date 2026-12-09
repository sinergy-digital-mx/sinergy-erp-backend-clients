"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WEEKS_PER_MONTH = void 0;
exports.estimateConsumption = estimateConsumption;
exports.WEEKS_PER_MONTH = 52 / 12;
const DAY_MS = 24 * 60 * 60 * 1000;
const SOON_DAYS = 2;
function round(value, decimals = 3) {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
}
function startOfDay(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
}
function estimateConsumption(input) {
    const weeks = Math.max(1, input.weeks);
    const purchaseDays = Math.max(0, input.purchaseDays);
    const quantity = Math.max(0, input.periodQuantity);
    const weekly = quantity / weeks;
    const perPurchase = purchaseDays > 0 ? quantity / purchaseDays : 0;
    let avgDaysBetween = null;
    if (purchaseDays >= 2 && input.firstPurchaseAt && input.lastPurchaseAt) {
        const span = (startOfDay(input.lastPurchaseAt) - startOfDay(input.firstPurchaseAt)) / DAY_MS;
        if (span > 0)
            avgDaysBetween = span / (purchaseDays - 1);
    }
    let nextOrderAt = null;
    let daysUntilNext = null;
    let dueStatus = null;
    if (avgDaysBetween != null && input.lastPurchaseAt) {
        const next = startOfDay(input.lastPurchaseAt) + Math.round(avgDaysBetween) * DAY_MS;
        nextOrderAt = new Date(next).toISOString();
        daysUntilNext = Math.round((next - startOfDay(input.now)) / DAY_MS);
        dueStatus = daysUntilNext < 0 ? 'overdue' : daysUntilNext <= SOON_DAYS ? 'soon' : 'scheduled';
    }
    return {
        weekly_avg: round(weekly),
        monthly_avg: round(weekly * exports.WEEKS_PER_MONTH),
        avg_quantity_per_purchase: round(perPurchase),
        avg_days_between: avgDaysBetween == null ? null : round(avgDaysBetween, 1),
        purchases_per_week: round(purchaseDays / weeks, 2),
        next_order_at: nextOrderAt,
        expected_quantity: avgDaysBetween == null ? null : round(perPurchase),
        days_until_next: daysUntilNext,
        due_status: dueStatus,
    };
}
//# sourceMappingURL=customer-consumption.util.js.map