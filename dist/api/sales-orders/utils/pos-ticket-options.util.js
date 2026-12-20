"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SHORT_TICKET_OPTIONS = exports.FULL_TICKET_OPTIONS = exports.DEFAULT_FOOTER_TEXT = void 0;
exports.sanitizeTicketOptions = sanitizeTicketOptions;
exports.resolveTicketOptions = resolveTicketOptions;
exports.DEFAULT_FOOTER_TEXT = [
    '¡GRACIAS POR SU PREFERENCIA!',
    'REVISE SU CAMBIO Y SU MERCANCIA',
    'NO HAY CAMBIOS NI DEVOLUCIONES',
].join('\n');
exports.FULL_TICKET_OPTIONS = {
    header_text: '',
    show_rfc: true,
    show_date: true,
    show_address: true,
    show_phone: true,
    show_column_headers: true,
    show_quantity_price: true,
    show_totals_breakdown: true,
    show_payments: true,
    show_counts: true,
    show_sale_info: true,
    show_customer: true,
    show_notes: true,
    footer_text: exports.DEFAULT_FOOTER_TEXT,
    show_invoice_qr: true,
    text_bold: false,
    text_tall: false,
};
exports.SHORT_TICKET_OPTIONS = {
    ...exports.FULL_TICKET_OPTIONS,
    show_rfc: false,
    show_date: true,
    show_address: false,
    show_phone: false,
    show_column_headers: false,
    show_quantity_price: false,
    show_totals_breakdown: false,
    show_payments: false,
    show_counts: false,
    show_sale_info: false,
    show_customer: false,
    show_notes: false,
    footer_text: '',
    show_invoice_qr: false,
};
const BOOLEAN_KEYS = Object.keys(exports.FULL_TICKET_OPTIONS).filter((key) => typeof exports.FULL_TICKET_OPTIONS[key] === 'boolean');
const TEXT_LIMITS = { header_text: 60, footer_text: 400 };
function sanitizeTicketOptions(raw) {
    if (!raw || typeof raw !== 'object')
        return {};
    const source = raw;
    const out = {};
    for (const key of BOOLEAN_KEYS) {
        if (typeof source[key] === 'boolean')
            out[key] = source[key];
    }
    for (const [key, max] of Object.entries(TEXT_LIMITS)) {
        const value = source[key];
        if (typeof value === 'string') {
            out[key] = value.replace(/\r/g, '').slice(0, max ?? 60);
        }
    }
    return out;
}
function resolveTicketOptions(rows, fiscalConfigurationId, billingBranchId) {
    const parse = (value) => {
        if (typeof value === 'string') {
            try {
                return sanitizeTicketOptions(JSON.parse(value));
            }
            catch {
                return {};
            }
        }
        return sanitizeTicketOptions(value);
    };
    const org = rows.find((r) => !r.fiscal_configuration_id && !r.billing_branch_id);
    const fiscal = fiscalConfigurationId
        ? rows.find((r) => r.fiscal_configuration_id === fiscalConfigurationId && !r.billing_branch_id)
        : undefined;
    const branch = billingBranchId ? rows.find((r) => r.billing_branch_id === billingBranchId) : undefined;
    return {
        ...exports.FULL_TICKET_OPTIONS,
        ...(org ? parse(org.options) : {}),
        ...(fiscal ? parse(fiscal.options) : {}),
        ...(branch ? parse(branch.options) : {}),
    };
}
//# sourceMappingURL=pos-ticket-options.util.js.map