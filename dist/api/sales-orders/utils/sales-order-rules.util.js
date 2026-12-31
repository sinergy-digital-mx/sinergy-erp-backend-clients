"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultSalesOrderRules = defaultSalesOrderRules;
exports.normalizeSalesOrderRules = normalizeSalesOrderRules;
exports.readSalesOrderRules = readSalesOrderRules;
function defaultSalesOrderRules() {
    return {
        list_branch: true,
        list_scope: true,
        list_notes: false,
        list_created_time: false,
        list_delivery_date: false,
        min_order_amount: null,
        credit_note_free_amount: null,
        allow_zero_quantity: false,
        confirm_zero_price: false,
        keep_drafts: false,
        full_edit: false,
        product_history: false,
        notify_group_on_change: false,
        list_ai: false,
        row_colors: false,
        customer_products: false,
        confirm_to_customer: false,
        remissions: false,
        notify_group: null,
    };
}
const MAX_MIN_AMOUNT = 10_000_000;
function normalizeSalesOrderRules(raw) {
    const rules = defaultSalesOrderRules();
    const source = raw && typeof raw === 'object' ? raw : {};
    for (const key of Object.keys(rules)) {
        if (typeof rules[key] === 'boolean' && typeof source[key] === 'boolean') {
            rules[key] = source[key];
        }
    }
    const amount = Number(source.min_order_amount);
    if (source.min_order_amount != null && Number.isFinite(amount) && amount > 0) {
        rules.min_order_amount = Math.min(Math.round(amount * 100) / 100, MAX_MIN_AMOUNT);
    }
    const free = Number(source.credit_note_free_amount);
    if (source.credit_note_free_amount != null && source.credit_note_free_amount !== '' && Number.isFinite(free) && free >= 0) {
        rules.credit_note_free_amount = Math.min(Math.round(free * 100) / 100, MAX_MIN_AMOUNT);
    }
    const group = source.notify_group;
    const groupId = typeof group?.id === 'string' ? group.id.trim() : '';
    if (groupId) {
        rules.notify_group = { id: groupId.slice(0, 80), name: String(group?.name ?? '').trim().slice(0, 120) };
    }
    return rules;
}
function readSalesOrderRules(fields) {
    const source = fields && typeof fields === 'object' ? fields : {};
    return normalizeSalesOrderRules(source.rules);
}
//# sourceMappingURL=sales-order-rules.util.js.map