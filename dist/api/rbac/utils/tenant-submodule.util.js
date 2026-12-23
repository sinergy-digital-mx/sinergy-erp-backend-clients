"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ADVANCE_PAYMENTS_SUBMODULE = exports.POS_CREDIT_PAYMENTS_SUBMODULE = exports.POS_DIRECT_SALE_SUBMODULE = exports.POS_NO_INVENTORY_SUBMODULE = exports.PRODUCT_FREIGHT_SUBMODULE = exports.PRODUCT_SIZES_SUBMODULE = exports.SPECIAL_ORDERS_SUBMODULE = void 0;
exports.loadEnabledSubmodules = loadEnabledSubmodules;
exports.isSubmoduleEnabled = isSubmoduleEnabled;
exports.isAdvanceInvoicingEnabled = isAdvanceInvoicingEnabled;
async function loadEnabledSubmodules(query, tenantId) {
    const rows = await query(`SELECT child.code
     FROM modules child
     INNER JOIN tenant_modules tc ON tc.module_id = child.id AND tc.tenant_id = ? AND tc.is_enabled = 1
     INNER JOIN tenant_modules tp ON tp.module_id = child.parent_module_id AND tp.tenant_id = ? AND tp.is_enabled = 1
     WHERE child.parent_module_id IS NOT NULL`, [tenantId, tenantId]);
    return rows.map((row) => String(row.code));
}
async function isSubmoduleEnabled(query, tenantId, code) {
    const rows = await query(`SELECT 1
     FROM modules child
     INNER JOIN tenant_modules tc ON tc.module_id = child.id AND tc.tenant_id = ? AND tc.is_enabled = 1
     INNER JOIN tenant_modules tp ON tp.module_id = child.parent_module_id AND tp.tenant_id = ? AND tp.is_enabled = 1
     WHERE child.code = ?
     LIMIT 1`, [tenantId, tenantId, code]);
    return rows.length > 0;
}
exports.SPECIAL_ORDERS_SUBMODULE = 'special_orders';
exports.PRODUCT_SIZES_SUBMODULE = 'product_sizes';
exports.PRODUCT_FREIGHT_SUBMODULE = 'product_freight';
exports.POS_NO_INVENTORY_SUBMODULE = 'pos_no_inventory';
exports.POS_DIRECT_SALE_SUBMODULE = 'pos_direct_sale';
exports.POS_CREDIT_PAYMENTS_SUBMODULE = 'pos_credit_payments';
exports.ADVANCE_PAYMENTS_SUBMODULE = 'advance_payments';
async function isAdvanceInvoicingEnabled(query, fiscal) {
    if (!fiscal?.advance_invoicing_enabled || !fiscal.tenant_id)
        return false;
    return isSubmoduleEnabled(query, fiscal.tenant_id, exports.ADVANCE_PAYMENTS_SUBMODULE);
}
//# sourceMappingURL=tenant-submodule.util.js.map