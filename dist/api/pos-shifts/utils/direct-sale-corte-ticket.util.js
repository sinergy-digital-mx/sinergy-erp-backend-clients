"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toUtcDate = toUtcDate;
exports.formatCorteTime = formatCorteTime;
exports.formatCorteDate = formatCorteDate;
exports.buildDirectCorteTicketLines = buildDirectCorteTicketLines;
const escpos_util_1 = require("../../sales-orders/utils/escpos.util");
const unclosed_shift_alert_1 = require("./unclosed-shift-alert");
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function toUtcDate(value) {
    if (value instanceof Date)
        return value;
    const text = String(value).trim();
    return new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(text) ? text : `${text.replace(' ', 'T')}Z`);
}
function formatCorteTime(value) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: unclosed_shift_alert_1.POS_CALENDAR_TIMEZONE,
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    }).formatToParts(toUtcDate(value));
    const get = (type) => parts.find((p) => p.type === type)?.value ?? '';
    return `${get('hour')}:${get('minute')} ${get('dayPeriod').toLowerCase()}`;
}
function formatCorteDate(shiftDate) {
    const [y, m, d] = String(shiftDate).slice(0, 10).split('-').map(Number);
    return `${d} ${MONTHS[(m || 1) - 1]} ${y}`;
}
function formatQuantity(value) {
    return Number.isInteger(value) ? String(value) : value.toFixed(3).replace(/\.?0+$/, '');
}
function buildDirectCorteTicketLines(input) {
    const total = input.sales.reduce((sum, sale) => sum + Number(sale.total || 0), 0);
    const lines = [
        `!CB!CORTE ${input.number} - ${formatCorteDate(input.shiftDate)}`,
        `!C!${formatCorteTime(input.openedAt)} a ${input.closedAt ? formatCorteTime(input.closedAt) : 'abierto'}`,
        '',
        `!N!${(0, escpos_util_1.compactMoneyLine)('VENTA', 'TOTAL')}`,
    ];
    if (!input.sales.length) {
        lines.push('!N!Sin ventas');
    }
    for (const sale of input.sales) {
        lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)(`${sale.folio}  ${formatCorteTime(sale.created_at)}`, (0, escpos_util_1.formatMoney)(Number(sale.total || 0)))}`);
    }
    if (input.products.length) {
        lines.push('', `!N!${(0, escpos_util_1.compactMoneyLine)('PRODUCTOS', 'TOTAL')}`);
        for (const product of input.products) {
            lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)(`${formatQuantity(Number(product.quantity))} ${product.name}`, (0, escpos_util_1.formatMoney)(Number(product.total || 0)))}`);
        }
    }
    lines.push('', `!N!${(0, escpos_util_1.compactMoneyLine)('Ventas:', String(input.sales.length))}`, `!N!${(0, escpos_util_1.compactMoneyLine)('Total efectivo:', (0, escpos_util_1.formatMoney)(total))}`);
    return lines;
}
//# sourceMappingURL=direct-sale-corte-ticket.util.js.map