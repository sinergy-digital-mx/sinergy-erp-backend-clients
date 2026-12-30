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
exports.ProductMovementHistoryService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const LIMIT = 15;
let ProductMovementHistoryService = class ProductMovementHistoryService {
    dataSource;
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async find(tenantId, productId, options) {
        const [customer, sales, purchases] = await Promise.all([
            options.customerId ? this.sales(tenantId, productId, options.excludeOrderId, options.customerId) : Promise.resolve([]),
            this.sales(tenantId, productId, options.excludeOrderId),
            options.includePurchases ? this.purchases(tenantId, productId) : Promise.resolve(null),
        ]);
        return { customer, sales, purchases };
    }
    async customerPurchases(tenantId, productId, customerId) {
        const rows = await this.dataSource.query(`SELECT so.folio, so.created_at AS date, so.currency, d.quantity, u.name AS uom,
              d.unit_price - COALESCE(d.discount_unit, 0) AS unit_price
         FROM inv_s_sales_order_details d
         JOIN inv_s_sales_orders so ON so.id = d.sales_order_id
         LEFT JOIN product_uoms pu ON pu.id = d.product_uom_id
         LEFT JOIN uom_catalog u ON u.id = pu.uom_catalog_id
        WHERE d.product_id = ? AND so.tenant_id = ? AND so.customer_id = ? AND so.general_status <> 'Cancelada'
        ORDER BY so.created_at DESC
        LIMIT 10`, [productId, tenantId, customerId]);
        return rows.map((row) => ({
            date: row.date,
            folio: String(row.folio ?? ''),
            quantity: Number(row.quantity) || 0,
            uom: String(row.uom ?? ''),
            unit_price: Number(row.unit_price) || 0,
            currency: String(row.currency || 'MXN'),
        }));
    }
    async sales(tenantId, productId, excludeOrderId, customerId) {
        const params = [productId, tenantId];
        if (customerId)
            params.push(customerId);
        if (excludeOrderId)
            params.push(excludeOrderId);
        const rows = await this.dataSource.query(`SELECT so.id, so.folio, so.created_at AS date, so.general_status AS status, so.currency,
              d.quantity, d.unit_price, u.name AS uom,
              COALESCE(NULLIF(so.walk_in_name, ''), NULLIF(c.company_name, ''), TRIM(CONCAT(COALESCE(c.name, ''), ' ', COALESCE(c.lastname, '')))) AS party
         FROM inv_s_sales_order_details d
         JOIN inv_s_sales_orders so ON so.id = d.sales_order_id
         LEFT JOIN customers c ON c.id = so.customer_id
         LEFT JOIN product_uoms pu ON pu.id = d.product_uom_id
         LEFT JOIN uom_catalog u ON u.id = pu.uom_catalog_id
        WHERE d.product_id = ? AND so.tenant_id = ? AND so.general_status <> 'Cancelada'
          ${customerId ? 'AND so.customer_id = ?' : ''}
          ${excludeOrderId ? 'AND so.id <> ?' : ''}
        ORDER BY so.created_at DESC
        LIMIT ${LIMIT}`, params);
        return rows.map(toMovement);
    }
    async purchases(tenantId, productId) {
        const rows = await this.dataSource.query(`SELECT po.id, po.folio, po.created_at AS date, po.general_status AS status, po.payment_currency AS currency,
              d.quantity, d.unit_total AS unit_price, u.name AS uom,
              COALESCE(NULLIF(v.company_name, ''), v.name) AS party
         FROM inv_s_purchase_order_batch_detail d
         JOIN inv_s_purchase_order_batch po ON po.id = d.purchase_order_batch_id
         LEFT JOIN vendors v ON v.id = po.vendor_id
         LEFT JOIN product_uoms pu ON pu.id = d.product_uom_id
         LEFT JOIN uom_catalog u ON u.id = pu.uom_catalog_id
        WHERE d.product_id = ? AND po.tenant_id = ? AND po.general_status <> 'Cancelada'
        ORDER BY po.created_at DESC
        LIMIT ${LIMIT}`, [productId, tenantId]);
        return rows.map(toMovement);
    }
};
exports.ProductMovementHistoryService = ProductMovementHistoryService;
exports.ProductMovementHistoryService = ProductMovementHistoryService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], ProductMovementHistoryService);
function toMovement(row) {
    return {
        id: String(row.id),
        folio: String(row.folio ?? ''),
        date: row.date,
        party: String(row.party ?? '').trim(),
        status: String(row.status ?? ''),
        quantity: Number(row.quantity) || 0,
        uom: String(row.uom ?? ''),
        unit_price: Number(row.unit_price) || 0,
        currency: String(row.currency || 'MXN'),
    };
}
//# sourceMappingURL=product-movement-history.service.js.map