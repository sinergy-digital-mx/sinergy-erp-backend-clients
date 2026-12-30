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
exports.PriceUpdateDataService = exports.UOMS_PER_PRODUCT = void 0;
exports.compareLists = compareLists;
exports.sortUoms = sortUoms;
exports.asDateText = asDateText;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const price_update_util_1 = require("../utils/price-update.util");
exports.UOMS_PER_PRODUCT = 2;
let PriceUpdateDataService = class PriceUpdateDataService {
    dataSource;
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async loadLists(tenantId, options = {}, db = this.dataSource) {
        const where = ['pl.tenant_id = ?'];
        const params = [tenantId];
        if (options.activeOnly)
            where.push('pl.is_active = 1');
        if (options.ids) {
            if (!options.ids.length)
                return [];
            where.push('pl.id IN (?)');
            params.push(options.ids);
        }
        const rows = (await db.query(`SELECT pl.id, pl.name, pl.list_number, pl.margin_percent, pl.is_active,
              pl.fiscal_configuration_id, fc.razon_social
       FROM product_price_lists pl
       LEFT JOIN fiscal_configurations fc ON fc.id = pl.fiscal_configuration_id
       WHERE ${where.join(' AND ')}`, params));
        return rows
            .map((row) => {
            const listNumber = row.list_number == null ? null : Number(row.list_number);
            const margin = row.margin_percent == null ? null : Number(row.margin_percent);
            return {
                id: row.id,
                name: row.name,
                list_number: listNumber,
                margin_percent: margin,
                label: (0, price_update_util_1.priceListLabel)(listNumber, row.name),
                is_active: row.is_active === 1 || row.is_active === true,
                fiscal_configuration_id: row.fiscal_configuration_id ?? null,
                razon_social: row.razon_social ?? null,
            };
        })
            .sort(compareLists);
    }
    async countPricedProducts(tenantId) {
        const rows = await this.dataSource.query(`SELECT pp.price_list_id, COUNT(DISTINCT pp.product_id) AS total
       FROM product_prices pp
       INNER JOIN products p ON p.id = pp.product_id AND p.is_active = 1
       WHERE p.tenant_id = ? AND pp.price > 0
       GROUP BY pp.price_list_id`, [tenantId]);
        return new Map(rows.map((row) => [row.price_list_id, Number(row.total)]));
    }
    async loadPurchaseCosts(tenantId, db = this.dataSource) {
        const rows = await db.query(`SELECT product_id, cost, updated_at, note FROM price_update_purchase_costs WHERE tenant_id = ?`, [tenantId]);
        return new Map(rows.map((row) => [row.product_id, { cost: Number(row.cost), at: row.updated_at, note: row.note }]));
    }
    async loadUoms(productIds, db = this.dataSource) {
        const map = new Map();
        if (!productIds.length)
            return map;
        const rows = (await db.query(`SELECT pu.id, pu.product_id, pu.factor, pu.is_base, uc.name AS uom_name
       FROM product_uoms pu
       INNER JOIN uom_catalog uc ON uc.id = pu.uom_catalog_id
       WHERE pu.product_id IN (?)`, [productIds]));
        for (const row of rows) {
            const list = map.get(row.product_id) ?? [];
            list.push({
                id: row.id,
                name: row.uom_name,
                factor: Number(row.factor) || 1,
                is_base: row.is_base === true || row.is_base === 1,
            });
            map.set(row.product_id, list);
        }
        for (const [productId, list] of map)
            map.set(productId, sortUoms(list));
        return map;
    }
    async loadPurchases(tenantId, productIds, db = this.dataSource) {
        const map = new Map();
        if (productIds && !productIds.length)
            return map;
        const productFilter = productIds ? 'AND d.product_id IN (?)' : '';
        const params = [tenantId];
        if (productIds)
            params.push(productIds);
        const rows = (await db.query(`SELECT product_id, folio, purchased_at, base_cost, purchase_rank
       FROM (
         SELECT
           product_id, folio, purchased_at, base_cost,
           ROW_NUMBER() OVER (
             PARTITION BY product_id
             ORDER BY purchased_at DESC, purchase_id DESC
           ) AS purchase_rank
         FROM (
           SELECT
             d.product_id,
             b.id AS purchase_id,
             b.folio,
             COALESCE(b.updated_at, b.created_at) AS purchased_at,
             ROUND(
               CASE
                 WHEN d.received_original_unit_total IS NOT NULL
                   AND ru.factor IS NOT NULL AND ru.factor > 0
                   THEN d.received_original_unit_total / ru.factor
                 WHEN pu.factor IS NOT NULL AND pu.factor > 0
                   THEN COALESCE(d.received_original_unit_total, d.unit_total) / pu.factor
                 ELSE NULL
               END
             , 4) AS base_cost,
             ROW_NUMBER() OVER (
               PARTITION BY d.product_id, b.id
               ORDER BY d.updated_at DESC, d.id DESC
             ) AS line_rank
           FROM inv_s_purchase_order_batch_detail d
           INNER JOIN inv_s_purchase_order_batch b ON b.id = d.purchase_order_batch_id
           INNER JOIN product_uoms pu ON pu.id = d.product_uom_id
           LEFT JOIN product_uoms ru
             ON ru.product_id = d.product_id
            AND ru.uom_catalog_id = d.received_original_uom_id
           WHERE b.tenant_id = ?
             AND b.general_status = 'Recibida'
             ${productFilter}
         ) purchase_lines
         WHERE line_rank = 1 AND base_cost IS NOT NULL
       ) purchases
       WHERE purchase_rank <= 2
       ORDER BY product_id, purchase_rank`, params));
        for (const row of rows) {
            const list = map.get(row.product_id) ?? [];
            list.push({
                product_id: row.product_id,
                folio: row.folio,
                purchased_at: asDateText(row.purchased_at),
                base_cost: Number(row.base_cost),
            });
            map.set(row.product_id, list);
        }
        return map;
    }
};
exports.PriceUpdateDataService = PriceUpdateDataService;
exports.PriceUpdateDataService = PriceUpdateDataService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], PriceUpdateDataService);
function compareLists(a, b) {
    const aNumber = a.list_number == null ? Number.MAX_SAFE_INTEGER : a.list_number;
    const bNumber = b.list_number == null ? Number.MAX_SAFE_INTEGER : b.list_number;
    if (aNumber !== bNumber)
        return aNumber - bNumber;
    return a.name.localeCompare(b.name, 'es');
}
function sortUoms(uoms) {
    return [...uoms].sort((a, b) => {
        if (a.is_base !== b.is_base)
            return a.is_base ? -1 : 1;
        if (a.factor !== b.factor)
            return a.factor - b.factor;
        return a.name.localeCompare(b.name, 'es');
    });
}
function asDateText(value) {
    if (value == null)
        return '';
    if (value instanceof Date)
        return value.toISOString();
    return String(value);
}
//# sourceMappingURL=price-update-data.service.js.map