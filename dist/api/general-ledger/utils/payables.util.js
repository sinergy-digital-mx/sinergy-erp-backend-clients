"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.endOfMonth = void 0;
exports.dueDate = dueDate;
exports.bucketOf = bucketOf;
exports.sumBuckets = sumBuckets;
const ledger_postings_util_1 = require("./ledger-postings.util");
const SOON_DAYS = 10;
const endOfMonth = (date) => {
    const [year, month] = date.split('-').map(Number);
    return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
};
exports.endOfMonth = endOfMonth;
function dueDate(input) {
    const credit = input.credit_days === null ? null : plusDays(input.credit_from, input.credit_days);
    if (input.method !== 'PUE')
        return credit;
    const limit = (0, exports.endOfMonth)(input.invoiced_on);
    return credit && credit < limit ? credit : limit;
}
const plusDays = (date, days) => new Date(Date.parse(`${date}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
function bucketOf(due, today) {
    if (!due)
        return { bucket: 'no_date', days_late: 0 };
    const days = Math.round((Date.parse(`${due}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
    if (days >= 0)
        return { bucket: days <= SOON_DAYS ? 'soon' : 'later', days_late: 0 };
    const late = -days;
    return { bucket: late <= 7 ? 'late_7' : late <= 14 ? 'late_14' : late <= 21 ? 'late_21' : 'late_more', days_late: late };
}
function sumBuckets(items) {
    const totals = { late_7: 0, late_14: 0, late_21: 0, late_more: 0, soon: 0, later: 0, no_date: 0 };
    for (const item of items)
        if (item.currency === 'MXN')
            totals[item.bucket] = (0, ledger_postings_util_1.round2)(totals[item.bucket] + item.pending);
    return totals;
}
//# sourceMappingURL=payables.util.js.map