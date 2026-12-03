"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PAYMENT_REMINDER_TEMPLATE_VARIABLES = exports.DEFAULT_PAYMENT_REMINDER_TEMPLATE = void 0;
exports.isContractRemindable = isContractRemindable;
exports.normalizeReminderConfig = normalizeReminderConfig;
exports.buildPaymentReminderGroups = buildPaymentReminderGroups;
exports.formatReminderMoney = formatReminderMoney;
exports.formatReminderDate = formatReminderDate;
exports.reminderItemLabel = reminderItemLabel;
exports.overdueCountLabel = overdueCountLabel;
exports.reminderTemplateValues = reminderTemplateValues;
exports.renderReminderTemplate = renderReminderTemplate;
exports.buildPaymentReminderCaption = buildPaymentReminderCaption;
exports.paymentReminderSubject = paymentReminderSubject;
exports.paymentReminderEmailHtml = paymentReminderEmailHtml;
exports.reminderPayloadSummary = reminderPayloadSummary;
const contract_currency_util_1 = require("../../contracts/contract-currency.util");
const contract_payment_settlement_util_1 = require("../../contracts/utils/contract-payment-settlement.util");
const late_interest_util_1 = require("../../contracts/utils/late-interest.util");
const payment_receipt_whatsapp_util_1 = require("../../contracts/contract-payments/payment-receipt-whatsapp.util");
const notifications_constants_1 = require("../notifications.constants");
const CLOSED_CONTRACT_STATUSES = ['cancelado', 'completado'];
function isContractRemindable(status) {
    return !CLOSED_CONTRACT_STATUSES.includes(String(status ?? '').toLowerCase().trim());
}
function normalizeReminderConfig(raw) {
    const kinds = Array.isArray(raw?.kinds)
        ? raw.kinds.filter((kind) => notifications_constants_1.PAYMENT_REMINDER_KINDS.includes(kind))
        : [];
    const minDays = Math.floor(Number(raw?.min_days_overdue));
    const repeat = Math.floor(Number(raw?.repeat_every_days));
    return {
        kinds: kinds.length ? [...new Set(kinds)] : [...notifications_constants_1.DEFAULT_PAYMENT_REMINDER_CONFIG.kinds],
        min_days_overdue: Number.isFinite(minDays) && minDays >= 1 ? Math.min(minDays, 365) : 1,
        repeat_every_days: Number.isFinite(repeat) && repeat >= 1 ? Math.min(repeat, 90) : 1,
    };
}
function dateKey(value) {
    if (!value)
        return '';
    if (typeof value === 'string')
        return value.slice(0, 10);
    const pad = (n) => String(n).padStart(2, '0');
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}
function customerEmail(customer) {
    const candidates = [customer?.email, customer?.additional_email];
    for (const value of candidates) {
        const email = String(value ?? '').trim();
        if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
            return email;
    }
    return '';
}
function buildPaymentReminderGroups(contracts, config, today = new Date()) {
    const kinds = new Set(config.kinds);
    const minDays = Math.max(1, config.min_days_overdue || 1);
    const groups = [];
    for (const contract of contracts) {
        if (!contract.customer || !isContractRemindable(contract.status))
            continue;
        const interestConfig = (0, late_interest_util_1.resolveLateInterestConfig)(contract);
        const items = [];
        for (const row of contract.installments) {
            if (!kinds.has(row.kind) || !(0, contract_payment_settlement_util_1.isOpenPaymentStatus)(row.status))
                continue;
            const days = (0, late_interest_util_1.countDaysPastDue)(row.due_date, today);
            if (days < minDays)
                continue;
            const amount = Number(row.amount) || 0;
            const rawPending = Number(row.amount_pending);
            const pending = (0, contract_payment_settlement_util_1.roundPaymentMoney)(Number.isFinite(rawPending) && (rawPending > 0 || row.status === 'parcial') ? rawPending : amount);
            if (pending <= 0)
                continue;
            const interest = row.kind === 'payment'
                ? (0, late_interest_util_1.resolveLateInterest)({
                    amount,
                    status: row.status,
                    due_date: row.due_date,
                    late_interest_amount: row.late_interest_amount ?? null,
                    late_interest_waived: !!row.late_interest_waived,
                }, interestConfig, today).late_interest_amount
                : 0;
            items.push({
                id: row.id,
                kind: row.kind,
                payment_number: String(row.payment_number ?? ''),
                due_date: dateKey(row.due_date),
                days_overdue: days,
                pending,
                interest: (0, contract_payment_settlement_util_1.roundPaymentMoney)(interest),
                total: (0, contract_payment_settlement_util_1.roundPaymentMoney)(pending + interest),
            });
        }
        if (!items.length)
            continue;
        items.sort((a, b) => a.kind !== b.kind ? (a.kind === 'downpayment' ? -1 : 1) : a.due_date.localeCompare(b.due_date));
        const customer = contract.customer;
        const fullName = [customer.name, customer.lastname].filter(Boolean).join(' ').trim();
        const pendingTotal = (0, contract_payment_settlement_util_1.roundPaymentMoney)(items.reduce((sum, item) => sum + item.pending, 0));
        const interestTotal = (0, contract_payment_settlement_util_1.roundPaymentMoney)(items.reduce((sum, item) => sum + item.interest, 0));
        groups.push({
            contract_id: contract.id,
            contract_number: contract.contract_number || '',
            fiscal_configuration_id: contract.fiscal_configuration_id ?? null,
            currency: (0, contract_currency_util_1.resolveStoredContractCurrency)(contract.currency),
            lot: String(contract.lot ?? '').trim(),
            customer_id: customer.id,
            customer_name: fullName || 'Cliente',
            first_name: (0, payment_receipt_whatsapp_util_1.customerFirstName)(customer.name),
            phone: (0, payment_receipt_whatsapp_util_1.customerWhatsappPhone)(customer),
            email: customerEmail(customer),
            items,
            pending_total: pendingTotal,
            interest_total: interestTotal,
            total_due: (0, contract_payment_settlement_util_1.roundPaymentMoney)(pendingTotal + interestTotal),
            max_days_overdue: Math.max(...items.map((item) => item.days_overdue)),
        });
    }
    return groups.sort((a, b) => a.customer_name.localeCompare(b.customer_name, 'es'));
}
function formatReminderMoney(amount, currency) {
    const formatted = Number(amount || 0).toLocaleString('es-MX', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return `$${formatted} ${currency}`;
}
const MONTHS = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];
function formatReminderDate(key) {
    const [y, m, d] = String(key ?? '').slice(0, 10).split('-').map(Number);
    if (!y || !m || !d)
        return '—';
    return `${d} de ${MONTHS[m - 1]} de ${y}`;
}
function reminderItemLabel(item) {
    const label = item.kind === 'downpayment' ? 'Enganche' : 'Pago';
    return item.payment_number ? `${label} #${item.payment_number}` : label;
}
function overdueCountLabel(count) {
    return count === 1 ? '1 pago vencido' : `${count} pagos vencidos`;
}
exports.DEFAULT_PAYMENT_REMINDER_TEMPLATE = [
    'Hola {nombre}, 👋',
    'Te recordamos que tienes {pagos} del contrato {contrato} ({lote}).',
    '',
    'Total a pagar hoy: *{total}* (incluye {interes} de interés).',
    '',
    'Si ya pagaste, ignora este mensaje. ¡Gracias!',
].join('\n');
exports.PAYMENT_REMINDER_TEMPLATE_VARIABLES = [
    { key: '{nombre}', label: 'Nombre del cliente' },
    { key: '{pagos}', label: '"2 pagos vencidos"' },
    { key: '{contrato}', label: 'Número de contrato' },
    { key: '{lote}', label: 'Lote y manzana' },
    { key: '{total}', label: 'Total a pagar hoy' },
    { key: '{interes}', label: 'Interés moratorio' },
];
function reminderTemplateValues(group) {
    return {
        nombre: group.first_name,
        pagos: overdueCountLabel(group.items.length),
        contrato: group.contract_number,
        lote: group.lot,
        total: formatReminderMoney(group.total_due, group.currency),
        interes: group.interest_total > 0 ? formatReminderMoney(group.interest_total, group.currency) : '',
    };
}
function renderReminderTemplate(template, values) {
    const valueOf = (key) => String(values[key.toLowerCase()] ?? '').trim();
    let text = template.replace(/[ \t]?\(([^()]*)\)/g, (match, inner) => {
        const keys = [...inner.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
        return keys.length && keys.some((key) => !valueOf(key)) ? '' : match;
    });
    text = text.replace(/\{(\w+)\}/g, (match, key) => key.toLowerCase() in values ? valueOf(key) : match);
    return text.replace(/Hola\s+,/g, 'Hola,').replace(/[ \t]+\n/g, '\n').trim();
}
function buildPaymentReminderCaption(group, template) {
    const source = template?.trim() ? template : exports.DEFAULT_PAYMENT_REMINDER_TEMPLATE;
    return renderReminderTemplate(source, reminderTemplateValues(group));
}
function paymentReminderSubject(group, organizationName) {
    const base = `Recordatorio de pago · ${group.contract_number || 'contrato'}`;
    return organizationName?.trim() ? `${base} · ${organizationName.trim()}` : base;
}
function escapeHtml(value) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
function paymentReminderEmailHtml(caption, imageCid) {
    const body = escapeHtml(caption)
        .replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br>');
    const image = imageCid
        ? `<p style="margin:20px 0 0"><img src="cid:${imageCid}" alt="Recordatorio de pago" style="max-width:100%;width:520px;border-radius:12px"></p>`
        : '';
    return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#0f172a">${body}${image}</div>`;
}
function reminderPayloadSummary(group) {
    return {
        customer_name: group.customer_name,
        contract_number: group.contract_number,
        currency: group.currency,
        total_due: group.total_due,
        pending_total: group.pending_total,
        interest_total: group.interest_total,
        max_days_overdue: group.max_days_overdue,
        items: group.items.map((item) => ({
            kind: item.kind,
            payment_number: item.payment_number,
            due_date: item.due_date,
            days_overdue: item.days_overdue,
            total: item.total,
            interest: item.interest,
        })),
    };
}
//# sourceMappingURL=payment-reminder.util.js.map