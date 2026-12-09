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
exports.ProductUsageService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const PRODUCT_USAGE_QUERIES = [
    {
        key: 'quotations',
        singular: 'cotización',
        plural: 'cotizaciones',
        sql: `SELECT COUNT(DISTINCT quotation_id) AS n FROM inv_s_quotation_details WHERE product_id = ?`,
    },
    {
        key: 'sales_orders',
        singular: 'orden de venta / venta de POS',
        plural: 'órdenes de venta / ventas de POS',
        sql: `SELECT COUNT(DISTINCT sales_order_id) AS n FROM inv_s_sales_order_details WHERE product_id = ?`,
    },
    {
        key: 'purchase_orders',
        singular: 'orden de compra',
        plural: 'órdenes de compra',
        sql: `SELECT COUNT(DISTINCT purchase_order_batch_id) AS n FROM inv_s_purchase_order_batch_detail
          WHERE product_id = ? OR received_original_product_id = ?`,
    },
    {
        key: 'inventory_batches',
        singular: 'lote de inventario',
        plural: 'lotes de inventario',
        sql: `SELECT COUNT(*) AS n FROM inv_s_batches WHERE product_id = ?`,
    },
    {
        key: 'stock_movements',
        singular: 'movimiento de inventario',
        plural: 'movimientos de inventario',
        sql: `SELECT COUNT(*) AS n FROM inv_s_stock_ledger WHERE product_id = ?`,
    },
    {
        key: 'transfers',
        singular: 'transferencia',
        plural: 'transferencias',
        sql: `SELECT COUNT(*) AS n FROM inv_s_inventory_transfers WHERE product_id = ?`,
    },
    {
        key: 'audits',
        singular: 'auditoría de inventario',
        plural: 'auditorías de inventario',
        sql: `SELECT COUNT(*) AS n FROM inv_s_inventory_audits WHERE product_id = ?`,
    },
    {
        key: 'service_subscriptions',
        singular: 'suscripción de servicio',
        plural: 'suscripciones de servicio',
        sql: `SELECT COUNT(*) AS n FROM service_subscriptions WHERE product_id = ?`,
    },
];
const PRODUCT_UOM_USAGE_QUERIES = [
    {
        key: 'quotations',
        singular: 'cotización',
        plural: 'cotizaciones',
        params: 'row',
        sql: `SELECT COUNT(DISTINCT quotation_id) AS n FROM inv_s_quotation_details WHERE product_uom_id = ?`,
    },
    {
        key: 'sales_orders',
        singular: 'orden de venta / venta de POS',
        plural: 'órdenes de venta / ventas de POS',
        params: 'row',
        sql: `SELECT COUNT(DISTINCT sales_order_id) AS n FROM inv_s_sales_order_details WHERE product_uom_id = ?`,
    },
    {
        key: 'purchase_orders',
        singular: 'orden de compra',
        plural: 'órdenes de compra',
        params: 'po',
        sql: `SELECT COUNT(DISTINCT purchase_order_batch_id) AS n FROM inv_s_purchase_order_batch_detail
          WHERE product_uom_id = ?
             OR (product_id = ? AND (received_original_uom_id = ? OR received_converted_uom_id = ?))`,
    },
    {
        key: 'inventory_batches',
        singular: 'lote de inventario',
        plural: 'lotes de inventario',
        params: 'catalog',
        sql: `SELECT COUNT(*) AS n FROM inv_s_batches WHERE product_id = ? AND uom_id = ?`,
    },
    {
        key: 'stock_movements',
        singular: 'movimiento de inventario',
        plural: 'movimientos de inventario',
        params: 'catalog',
        sql: `SELECT COUNT(*) AS n FROM inv_s_stock_ledger WHERE product_id = ? AND uom_id = ?`,
    },
    {
        key: 'transfers',
        singular: 'transferencia',
        plural: 'transferencias',
        params: 'catalog',
        sql: `SELECT COUNT(*) AS n FROM inv_s_inventory_transfers WHERE product_id = ? AND uom_id = ?`,
    },
    {
        key: 'service_subscriptions',
        singular: 'suscripción de servicio',
        plural: 'suscripciones de servicio',
        params: 'row',
        sql: `SELECT COUNT(*) AS n FROM service_subscriptions WHERE product_uom_id = ?`,
    },
];
let ProductUsageService = class ProductUsageService {
    dataSource;
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async getProductUsage(productId, db = this.dataSource) {
        const sources = await Promise.all(PRODUCT_USAGE_QUERIES.map(async (query) => {
            const params = query.key === 'purchase_orders' ? [productId, productId] : [productId];
            return this.toSource(query, await this.count(db, query.sql, params));
        }));
        return this.summarize(sources);
    }
    async getProductUomUsage(row, db = this.dataSource) {
        const sources = await Promise.all(PRODUCT_UOM_USAGE_QUERIES.map(async (query) => {
            const params = query.params === 'row'
                ? [row.id]
                : query.params === 'catalog'
                    ? [row.product_id, row.uom_catalog_id]
                    : [row.id, row.product_id, row.uom_catalog_id, row.uom_catalog_id];
            return this.toSource(query, await this.count(db, query.sql, params));
        }));
        return this.summarize(sources);
    }
    describe(usage) {
        return usage.sources.map((source) => source.label).join(', ');
    }
    toSource(query, count) {
        return {
            key: query.key,
            count,
            label: `${count} ${count === 1 ? query.singular : query.plural}`,
        };
    }
    summarize(sources) {
        const used = sources.filter((source) => source.count > 0);
        return { total: used.reduce((sum, source) => sum + source.count, 0), sources: used };
    }
    async count(db, sql, params) {
        const rows = (await db.query(sql, params));
        return Number(rows[0]?.n ?? 0) || 0;
    }
};
exports.ProductUsageService = ProductUsageService;
exports.ProductUsageService = ProductUsageService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], ProductUsageService);
//# sourceMappingURL=product-usage.service.js.map