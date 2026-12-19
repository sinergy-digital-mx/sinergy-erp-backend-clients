"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ADVANCE_IN_POS_MESSAGE = exports.ADVANCES_POS_ONLY_MESSAGE = void 0;
exports.isAdvancesPosOnly = isAdvancesPosOnly;
exports.assertAdvanceActionOutsidePos = assertAdvanceActionOutsidePos;
const common_1 = require("@nestjs/common");
exports.ADVANCES_POS_ONLY_MESSAGE = 'Esta razón social maneja los anticipos solo desde Punto de venta.';
exports.ADVANCE_IN_POS_MESSAGE = 'Esta cotización tiene anticipo. Genera la venta o cancélala desde Punto de venta.';
function isAdvancesPosOnly(fiscal) {
    const value = fiscal?.advances_pos_only;
    return value === true || Number(value) === 1;
}
async function assertAdvanceActionOutsidePos(dataSource, source, documentId, tenantId) {
    const table = source === 'quotation' ? 'inv_s_quotations' : 'inv_s_sales_orders';
    const rows = await dataSource.query(`SELECT fc.advances_pos_only
       FROM ${table} d
       JOIN fiscal_configurations fc ON fc.id = d.fiscal_configuration_id
      WHERE d.id = ? AND d.tenant_id = ?
      LIMIT 1`, [documentId, tenantId]);
    if (isAdvancesPosOnly(rows[0])) {
        throw new common_1.BadRequestException(exports.ADVANCES_POS_ONLY_MESSAGE);
    }
}
//# sourceMappingURL=advances-pos-only.util.js.map