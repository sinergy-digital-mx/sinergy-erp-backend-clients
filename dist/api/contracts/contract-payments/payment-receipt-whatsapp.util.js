"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.customerWhatsappPhone = customerWhatsappPhone;
exports.resolveReceiptWhatsappPhone = resolveReceiptWhatsappPhone;
exports.receiptConceptLabel = receiptConceptLabel;
exports.customerFirstName = customerFirstName;
exports.buildReceiptWhatsappCaption = buildReceiptWhatsappCaption;
const whatsapp_util_1 = require("../../whatsapp/utils/whatsapp.util");
function customerWhatsappPhone(customer) {
    if (!customer)
        return '';
    const candidates = [
        [customer.phone, customer.phone_code],
        [customer.additional_phone, customer.additional_phone_code],
    ];
    for (const [phone, code] of candidates) {
        const digits = String(phone ?? '').replace(/\D/g, '');
        if (!digits)
            continue;
        const codeDigits = String(code ?? '').replace(/\D/g, '');
        return digits.length <= 10 && codeDigits ? `${codeDigits}${digits}` : digits;
    }
    return '';
}
function resolveReceiptWhatsappPhone(input, customer, defaultCountryCode) {
    const typed = String(input ?? '').trim();
    const raw = typed || customerWhatsappPhone(customer);
    if (!raw) {
        return { error: 'Indica un teléfono. El cliente no tiene uno registrado.' };
    }
    const phone = (0, whatsapp_util_1.normalizeWhatsappPhone)(raw, defaultCountryCode || undefined);
    if (!phone)
        return { error: 'El número de teléfono no es válido.' };
    return { phone };
}
const CONCEPTS = {
    payment: 'pago',
    downpayment: 'pago de enganche',
    hoa: 'cuota HOA',
};
function receiptConceptLabel(kind, paymentNumber) {
    const label = kind === 'downpayment' ? 'Enganche' : kind === 'hoa' ? 'Cuota HOA' : 'Pago';
    const number = String(paymentNumber ?? '').trim();
    return number ? `${label} #${number}` : label;
}
function customerFirstName(name) {
    return String(name ?? '').trim().split(/\s+/)[0] ?? '';
}
function buildReceiptWhatsappCaption(input) {
    const name = String(input.first_name ?? '').trim();
    const number = String(input.payment_number ?? '').trim();
    const contract = String(input.contract_number ?? '').trim();
    const lot = String(input.lot ?? '').trim();
    const concept = `${CONCEPTS[input.kind]}${number ? ` #${number}` : ''}`;
    let detail = `Te compartimos el recibo de tu ${concept}`;
    if (contract)
        detail += ` del contrato ${contract}`;
    if (lot)
        detail += ` (${lot})`;
    const lines = [name ? `Hola ${name}, 👋` : 'Hola, 👋', `${detail}.`, ''];
    const amount = String(input.amount_paid ?? '').trim();
    const date = String(input.payment_date ?? '').trim();
    const method = String(input.payment_method ?? '').trim();
    if (amount)
        lines.push(`Monto: *${amount}*`);
    if (date && date !== '—')
        lines.push(`Fecha: ${date}`);
    if (method)
        lines.push(`Forma de pago: ${method.charAt(0).toUpperCase()}${method.slice(1)}`);
    lines.push('', '¡Gracias por tu pago!');
    const org = String(input.organization_name ?? '').trim();
    if (org)
        lines.push(`— ${org}`);
    return lines.join('\n');
}
//# sourceMappingURL=payment-receipt-whatsapp.util.js.map