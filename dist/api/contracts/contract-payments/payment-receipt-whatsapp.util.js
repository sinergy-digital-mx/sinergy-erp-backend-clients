"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.customerWhatsappPhone = customerWhatsappPhone;
exports.resolveReceiptWhatsappPhone = resolveReceiptWhatsappPhone;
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
function buildReceiptWhatsappCaption(input) {
    const label = input.kind === 'downpayment'
        ? 'Recibo de enganche'
        : input.kind === 'hoa'
            ? 'Recibo de cuota HOA'
            : 'Recibo de pago';
    const number = String(input.payment_number ?? '').trim();
    const parts = [
        number ? `${label} #${number}` : label,
        String(input.contract_number ?? '').trim(),
        String(input.amount_paid ?? '').trim(),
    ].filter(Boolean);
    return parts.join(' · ');
}
//# sourceMappingURL=payment-receipt-whatsapp.util.js.map