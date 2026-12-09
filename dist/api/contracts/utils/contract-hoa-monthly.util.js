"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildHoaMonthlyAnalysis = buildHoaMonthlyAnalysis;
const contract_currency_util_1 = require("../contract-currency.util");
const contract_monthly_income_util_1 = require("./contract-monthly-income.util");
function money(value) {
    const n = Number(value);
    if (!Number.isFinite(n))
        return 0;
    return Math.round(n * 100) / 100;
}
function monthBounds(year, month) {
    const start = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const end = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    return { start, end };
}
function buildHoaMonthlyAnalysis(input) {
    const base = (0, contract_monthly_income_util_1.buildMonthlyIncomeAnalysis)({
        year: input.year,
        month: input.month,
        payments: input.quotas,
    });
    const propertyByContract = new Map();
    for (const quota of input.quotas) {
        const name = (quota.property_name || '').trim();
        if (name && !propertyByContract.has(quota.contract_id)) {
            propertyByContract.set(quota.contract_id, name);
        }
    }
    const contracts = base.contracts.map((row) => ({
        ...row,
        property_name: propertyByContract.get(row.contract_id) ?? '',
    }));
    const { start, end } = monthBounds(input.year, input.month);
    const receivedByCurrency = new Map();
    for (const receipt of input.receipts) {
        const paid = money(receipt.amount_paid);
        if (paid <= 0)
            continue;
        const currency = (0, contract_currency_util_1.resolveStoredContractCurrency)(receipt.currency);
        const summary = receivedByCurrency.get(currency) ??
            { currency, total: 0, quotas: 0, for_month: 0, for_prior: 0, for_future: 0 };
        const due = String(receipt.due_date || '').slice(0, 10);
        summary.total = money(summary.total + paid);
        summary.quotas += 1;
        if (due < start)
            summary.for_prior = money(summary.for_prior + paid);
        else if (due > end)
            summary.for_future = money(summary.for_future + paid);
        else
            summary.for_month = money(summary.for_month + paid);
        receivedByCurrency.set(currency, summary);
    }
    return {
        year: base.year,
        month: base.month,
        month_label: base.month_label,
        currencies: base.currencies,
        contracts,
        received: [...receivedByCurrency.values()].sort((a, b) => b.total - a.total),
    };
}
//# sourceMappingURL=contract-hoa-monthly.util.js.map