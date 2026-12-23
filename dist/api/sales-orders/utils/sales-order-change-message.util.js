"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildSalesOrderChangeMessage = buildSalesOrderChangeMessage;
exports.formatChangeDate = formatChangeDate;
exports.formatChangeTime = formatChangeTime;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MAX_CHANGES = 40;
function buildSalesOrderChangeMessage(input) {
    const shown = input.changes.slice(0, MAX_CHANGES);
    const rest = input.changes.length - shown.length;
    const delivery = [formatChangeDate(input.delivery_date), formatChangeTime(input.delivery_time)].filter(Boolean).join(', ');
    return [
        `*Cambió la orden ${input.folio}*`,
        input.customer?.trim() || '',
        delivery ? `Entrega: ${delivery}` : '',
        '',
        ...shown.map((change) => `• ${change}`),
        rest > 0 ? `• y ${rest} cambios más` : '',
        input.author?.trim() ? `\nLo cambió ${input.author.trim()}` : '',
    ]
        .filter((line, index) => line !== '' || index === 3)
        .join('\n');
}
function formatChangeDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
    return match ? `${MONTHS[Number(match[2]) - 1]} ${Number(match[3])} ${match[1].slice(2)}` : '';
}
function formatChangeTime(value) {
    const match = /^(\d{2}):(\d{2})/.exec(value ?? '');
    if (!match)
        return '';
    const hour = Number(match[1]);
    return `${hour % 12 || 12}:${match[2]} ${hour < 12 ? 'AM' : 'PM'}`;
}
//# sourceMappingURL=sales-order-change-message.util.js.map