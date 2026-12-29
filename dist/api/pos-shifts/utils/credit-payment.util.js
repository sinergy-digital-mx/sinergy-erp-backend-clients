"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.creditPaymentFolio = creditPaymentFolio;
exports.orderPaymentRate = orderPaymentRate;
exports.pendingInUsd = pendingInUsd;
exports.pendingToday = pendingToday;
exports.appliedAtTodayRate = appliedAtTodayRate;
exports.appliedMxn = appliedMxn;
exports.appliedToBalance = appliedToBalance;
exports.usdDebtRate = usdDebtRate;
exports.usdDebtRates = usdDebtRates;
exports.buildCreditPaymentTicketLines = buildCreditPaymentTicketLines;
exports.creditDueDate = creditDueDate;
exports.creditSummary = creditSummary;
const escpos_util_1 = require("../../sales-orders/utils/escpos.util");
const direct_sale_corte_ticket_util_1 = require("./direct-sale-corte-ticket.util");
const credit_note_util_1 = require("../../sales-orders/utils/credit-note.util");
const unclosed_shift_alert_1 = require("./unclosed-shift-alert");
const cash_drawer_1 = require("./cash-drawer");
const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
function creditPaymentFolio(number, series) {
    return `PC-${series ? `${series}-` : ''}${String(number).padStart(6, '0')}`;
}
function orderPaymentRate(order, dailyRate) {
    const own = order.currency === 'USD' ? Number(order.exchange_rate) : 0;
    return own > 0 ? own : dailyRate;
}
function pendingInUsd(pendingMxn, rate) {
    return Math.ceil(round(pendingMxn) / rate * 100 - 1e-6) / 100;
}
function pendingToday(pendingMxn, rates) {
    return round((pendingMxn / rates.invoice) * rates.today);
}
function appliedAtTodayRate(amount, pendingMxn, rates) {
    const due = pendingToday(pendingMxn, rates);
    if (amount > due + 0.001)
        return null;
    return amount > due - 0.001
        ? round(pendingMxn)
        : Math.min(round((amount / rates.today) * rates.invoice), round(pendingMxn));
}
function appliedMxn(amount, currency, pendingMxn, rate) {
    if (currency === 'MXN')
        return amount > pendingMxn + 0.001 ? null : round(amount);
    if (!rate)
        return null;
    const pending = pendingInUsd(pendingMxn, rate);
    if (amount > pending + 0.001)
        return null;
    return amount > pending - 0.001 ? round(pendingMxn) : Math.min(round(amount * rate), round(pendingMxn));
}
function appliedToBalance(amount, currency, pendingMxn, usdDebt, rate) {
    return currency === 'MXN' && usdDebt
        ? appliedAtTodayRate(amount, pendingMxn, usdDebt)
        : appliedMxn(amount, currency, pendingMxn, usdDebt?.invoice ?? rate);
}
function usdDebtRate(invoices, order) {
    const income = invoices.find((invoice) => (invoice.tipo_comprobante || 'I') === 'I' && invoice.invoice_role !== 'advance' && (0, credit_note_util_1.isInvoiceVigente)(invoice));
    if ((income ?? order).currency !== 'USD')
        return null;
    const own = Number(/[0-9.]+/.exec(income?.rate_attribute ?? '')?.[0]);
    return (own > 1 ? own : Number(order.exchange_rate)) || null;
}
function usdDebtRates(invoices, order, dailyRate) {
    const invoice = usdDebtRate(invoices, order);
    return invoice && dailyRate ? { invoice, today: dailyRate } : null;
}
const money = (value) => `$${(Number(value) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const row = (label, value) => (0, escpos_util_1.compactMoneyLine)(label, value).split('\n').map((line) => `!N!${line}`).join('\n');
const text = (value, style = 'N') => (0, escpos_util_1.wrapLines)(value).map((line) => `!${style}!${line}`);
const balanceText = (line) => {
    if (line.balance_mxn <= 0.004)
        return 'Liquidada';
    return line.balance_usd != null ? `USD ${line.balance_usd.toFixed(2)}` : money(line.balance_mxn);
};
function buildCreditPaymentTicketLines(ticket) {
    const usd = ticket.currency === 'USD';
    const lines = [
        '!CB!RECIBO DE PAGO A CREDITO',
        `!CB!${ticket.folio}`,
        `!C!${(0, direct_sale_corte_ticket_util_1.formatCorteDate)((0, unclosed_shift_alert_1.getTodayDateString)((0, direct_sale_corte_ticket_util_1.toUtcDate)(ticket.created_at)))} ${(0, direct_sale_corte_ticket_util_1.formatCorteTime)(ticket.created_at)}`,
        ...(ticket.branch_name ? text(ticket.branch_name, 'C') : []),
        '',
        ...text(`Cliente: ${ticket.customer_name}`),
        ...(ticket.cashier_name ? text(`Recibe: ${ticket.cashier_name}`) : []),
        ...text(`Forma de pago: ${ticket.method_label}`),
        ...(ticket.reference ? text(`Referencia: ${ticket.reference}`) : []),
        '',
    ];
    for (const line of ticket.lines) {
        lines.push(...text(line.invoice ? `${line.folio}  Factura ${line.invoice}` : line.folio), row('  Abono:', money(line.amount_mxn)), row('  Queda:', balanceText(line)));
    }
    lines.push('');
    if (usd)
        lines.push(row('RECIBIDO:', `USD ${ticket.amount.toFixed(2)}`));
    if (ticket.exchange_rate)
        lines.push(row('Tipo de cambio del dia:', String(Number(ticket.exchange_rate))));
    lines.push(row(usd ? 'Aplicado en pesos:' : 'TOTAL PAGADO:', money(ticket.amount_mxn)));
    if (ticket.customer_balance_mxn != null) {
        lines.push(row('Saldo del cliente hoy:', money(ticket.customer_balance_mxn)));
    }
    for (const complement of ticket.complements) {
        lines.push('', ...text(`Complemento de pago ${complement.folio}`), ...text(complement.uuid));
    }
    if (ticket.complement_pending) {
        lines.push('', ...text('Complemento de pago pendiente de timbrar'));
    }
    return [...lines, '', '', '!C!______________________', '!C!Firma'];
}
function creditDueDate(createdAt, days) {
    if (days == null)
        return null;
    const date = new Date(`${(0, unclosed_shift_alert_1.getTodayDateString)((0, direct_sale_corte_ticket_util_1.toUtcDate)(createdAt))}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + Number(days));
    return date.toISOString().slice(0, 10);
}
function creditSummary(row, used, overdue, dailyRate) {
    const limit = row && Number(row.credit_enabled) ? Number(row.credit_amount ?? 0) : 0;
    const currency = row?.credit_currency === 'USD' ? 'USD' : 'MXN';
    const rate = currency === 'USD' ? dailyRate : 1;
    const limitMxn = limit > 0 && rate ? (0, cash_drawer_1.roundPosMoney)(limit * rate) : null;
    return {
        limit: limit > 0 ? limit : null,
        currency,
        limit_mxn: limitMxn,
        days: row?.credit_days ?? null,
        used_mxn: used,
        available_mxn: limitMxn == null ? null : (0, cash_drawer_1.roundPosMoney)(limitMxn - used),
        overdue_mxn: overdue,
    };
}
//# sourceMappingURL=credit-payment.util.js.map