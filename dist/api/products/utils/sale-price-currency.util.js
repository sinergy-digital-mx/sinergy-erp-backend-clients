"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeSalePriceCurrency = normalizeSalePriceCurrency;
exports.hasUsdSalePrice = hasUsdSalePrice;
exports.toMxnSalePrice = toMxnSalePrice;
exports.loadUsdSaleRate = loadUsdSaleRate;
const unclosed_shift_alert_1 = require("../../pos-shifts/utils/unclosed-shift-alert");
function normalizeSalePriceCurrency(value) {
    return String(value ?? '').toUpperCase() === 'USD' ? 'USD' : 'MXN';
}
function hasUsdSalePrice(rows) {
    return rows.some((row) => normalizeSalePriceCurrency(row.currency) === 'USD');
}
function round(value, decimals) {
    const factor = 10 ** decimals;
    return Math.round((value + Number.EPSILON) * factor) / factor;
}
function toMxnSalePrice(row, usdRate) {
    const currency = normalizeSalePriceCurrency(row.currency);
    const price = Number(row.price ?? 0) || 0;
    if (currency === 'MXN') {
        return {
            price,
            total: Number(row.total ?? 0) || 0,
            currency,
            original_price: null,
            exchange_rate: null,
        };
    }
    if (!usdRate || !Number.isFinite(usdRate) || usdRate <= 0) {
        return null;
    }
    const priceMxn = round(price * usdRate, 2);
    const taxRate = (Number(row.iva_percentage ?? 0) + Number(row.ieps_percentage ?? 0)) / 100;
    return {
        price: priceMxn,
        total: round(priceMxn * (1 + taxRate), 2),
        currency,
        original_price: price,
        exchange_rate: usdRate,
    };
}
async function loadUsdSaleRate(manager, tenantId) {
    const rows = await manager.query(`SELECT exchange_rate FROM exchange_rates
      WHERE tenant_id = ? AND rate_date <= ?
      ORDER BY rate_date DESC, created_at DESC
      LIMIT 1`, [tenantId, (0, unclosed_shift_alert_1.getTodayDateString)()]);
    const rate = Number(rows[0]?.exchange_rate);
    return Number.isFinite(rate) && rate > 0 ? rate : null;
}
//# sourceMappingURL=sale-price-currency.util.js.map