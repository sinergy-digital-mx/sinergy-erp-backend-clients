"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SpecialOrderLinesService = void 0;
const common_1 = require("@nestjs/common");
const tenant_submodule_util_1 = require("../../rbac/utils/tenant-submodule.util");
const typeorm_1 = require("typeorm");
let SpecialOrderLinesService = class SpecialOrderLinesService {
    dataSource;
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async pending(tenantId) {
        const enabled = await (0, tenant_submodule_util_1.isSubmoduleEnabled)((sql, params) => this.dataSource.query(sql, params), tenantId, tenant_submodule_util_1.SPECIAL_ORDERS_SUBMODULE);
        if (!enabled) {
            throw new common_1.ForbiddenException('Sobre pedido no está activo para tu organización.');
        }
        const rows = await this.dataSource.query(`SELECT q.id AS quotation_id, q.folio, q.created_at AS quotation_date,
              COALESCE(NULLIF(c.company_name, ''), c.name) AS customer_name,
              p.id AS product_id, p.sku AS product_sku, p.name AS product_name,
              SUM(d.quantity) AS quantity, u.name AS uom_name
       FROM inv_s_quotations q
       INNER JOIN inv_s_quotation_details d ON d.quotation_id = q.id
       INNER JOIN products p ON p.id = d.product_id AND p.is_special_order = 1
       LEFT JOIN customers c ON c.id = q.customer_id
       LEFT JOIN product_uoms pu ON pu.id = d.product_uom_id
       LEFT JOIN uom_catalog u ON u.id = pu.uom_catalog_id
       WHERE q.tenant_id = ? AND q.general_status = 'Creada'
       GROUP BY q.id, q.folio, q.created_at, customer_name, p.id, p.sku, p.name, u.name
       ORDER BY q.created_at DESC
       LIMIT 500`, [tenantId]);
        return rows.map((row) => ({
            quotation_id: String(row.quotation_id),
            folio: String(row.folio),
            quotation_date: row.quotation_date,
            customer_name: row.customer_name ?? null,
            product_id: String(row.product_id),
            product_sku: String(row.product_sku),
            product_name: String(row.product_name),
            quantity: Number(row.quantity) || 0,
            uom_name: row.uom_name ?? null,
        }));
    }
};
exports.SpecialOrderLinesService = SpecialOrderLinesService;
exports.SpecialOrderLinesService = SpecialOrderLinesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], SpecialOrderLinesService);
//# sourceMappingURL=special-order-lines.service.js.map