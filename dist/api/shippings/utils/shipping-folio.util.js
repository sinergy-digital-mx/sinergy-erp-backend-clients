"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shippingDayKey = shippingDayKey;
exports.shippingFolioPrefix = shippingFolioPrefix;
exports.shippingFolio = shippingFolio;
exports.nextShippingFolio = nextShippingFolio;
const MONTHS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const WEEKDAYS = ['DOM', 'LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB'];
function shippingDayKey(value) {
    if (typeof value === 'string')
        return value.slice(0, 10);
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}
function shippingFolioPrefix(value) {
    const [y, m, d] = shippingDayKey(value).split('-').map(Number);
    const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    return `${MONTHS[m - 1]}${d}${String(y).slice(-2)}-${WEEKDAYS[weekday]}`;
}
function shippingFolio(value, sequence) {
    return `${shippingFolioPrefix(value)}-${sequence}`;
}
async function nextShippingFolio(query, tenantId, value) {
    const prefix = shippingFolioPrefix(value);
    const rows = await query(`SELECT folio FROM shippings WHERE tenant_id = ? AND folio LIKE ?`, [tenantId, `${prefix}-%`]);
    let max = 0;
    for (const row of rows) {
        const n = Number(String(row.folio ?? '').slice(prefix.length + 1));
        if (Number.isFinite(n) && n > max)
            max = n;
    }
    return shippingFolio(value, max + 1);
}
//# sourceMappingURL=shipping-folio.util.js.map