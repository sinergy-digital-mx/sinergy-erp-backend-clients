"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.POS_SCALE_SUBMODULE = exports.PRODUCT_SIZES_SUBMODULE = exports.SPECIAL_ORDERS_SUBMODULE = void 0;
exports.loadEnabledSubmodules = loadEnabledSubmodules;
exports.isSubmoduleEnabled = isSubmoduleEnabled;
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
exports.POS_SCALE_SUBMODULE = 'pos_scale';
//# sourceMappingURL=tenant-submodule.util.js.map