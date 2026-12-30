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
exports.PriceAgentDataService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const price_rule_util_1 = require("../utils/price-rule.util");
const price_advice_util_1 = require("../utils/price-advice.util");
const price_list_versions_service_1 = require("./price-list-versions.service");
const price_rule_service_1 = require("./price-rule.service");
const price_update_data_service_1 = require("./price-update-data.service");
let PriceAgentDataService = class PriceAgentDataService {
    dataSource;
    data;
    rules;
    constructor(dataSource, data, rules) {
        this.dataSource = dataSource;
        this.data = data;
        this.rules = rules;
    }
    async search(tenantId, search, limit = 15) {
        const words = search.split(/\s+/).filter(Boolean).slice(0, 6);
        if (!words.length)
            return [];
        const code = `COALESCE(NULLIF(TRIM(external_sku), ''), sku)`;
        const exact = await this.dataSource.query(`SELECT id, ${code} AS code, name FROM products
       WHERE tenant_id = ? AND is_active = 1 AND (id = ? OR sku = ? OR external_sku = ? OR name = ?) LIMIT 2`, [tenantId, search, search, search, search]);
        if (exact.length === 1)
            return exact;
        const likes = words.map((word) => `%${word.replace(/[\\%_]/g, '\\$&')}%`);
        return this.dataSource.query(`SELECT id, ${code} AS code, name FROM products
       WHERE tenant_id = ? AND is_active = 1
         AND ${words.map(() => `CONCAT_WS(' ', name, sku, external_sku) LIKE ?`).join(' AND ')}
       ORDER BY (name LIKE ?) DESC, CHAR_LENGTH(name), name LIMIT ?`, [tenantId, ...likes, `${search.replace(/[\\%_]/g, '\\$&')}%`, limit]);
    }
    async versions(tenantId) {
        const rows = await this.dataSource.query(`SELECT id, name, status, price_list_ids, scheduled_at FROM price_list_versions
       WHERE tenant_id = ? AND status IN ('draft', 'published') ORDER BY published_at DESC, number DESC`, [tenantId]);
        const versions = rows.map(({ scheduled_at, ...row }) => ({
            ...row,
            scheduled_for: row.status === 'draft' ? (0, price_list_versions_service_1.scheduledStamp)(scheduled_at) : null,
            price_list_ids: (0, price_list_versions_service_1.jsonIds)(row.price_list_ids),
        }));
        return {
            drafts: versions.filter((row) => row.status === 'draft'),
            published: versions.filter((row) => row.status === 'published'),
        };
    }
    async publishPreview(versionId) {
        const [row] = await this.dataSource.query(`SELECT CONCAT(COUNT(*), '-', COALESCE(BIT_XOR(CRC32(CONCAT(id, ':', price))), 0)) AS signature,
              SUM(previous_price > 0 AND ABS(price / previous_price - 1) > 0.2) AS big_changes
       FROM price_list_version_items WHERE version_id = ?`, [versionId]);
        return { signature: row.signature, big_changes: Number(row.big_changes ?? 0) };
    }
    async load(tenantId, productIds, options = {}) {
        if (productIds && !productIds.length)
            return [];
        const filter = productIds ? 'AND p.id IN (?)' : '';
        const scope = productIds ? [tenantId, productIds] : [tenantId];
        const { drafts, published } = await this.versions(tenantId);
        const [products, prices, lists, live, rules, purchases, drafted, bases, logs, replaced] = await Promise.all([
            this.dataSource.query(`SELECT p.id, COALESCE(NULLIF(TRIM(p.external_sku), ''), p.sku) AS code, p.name, p.target_margin_percent
         FROM products p WHERE p.tenant_id = ? AND p.is_active = 1 ${filter} ORDER BY p.name, p.id`, scope),
            this.dataSource.query(`SELECT pp.product_id, pp.price_list_id, pp.product_uom_id, pp.price
         FROM product_prices pp JOIN products p ON p.id = pp.product_id WHERE p.tenant_id = ? ${filter}`, scope),
            this.data.loadLists(tenantId, { activeOnly: true }),
            this.data.loadPurchaseCosts(tenantId),
            this.rules.load(tenantId),
            this.data.loadPurchases(tenantId, productIds),
            drafts.length
                ? this.dataSource.query(`SELECT product_id, price_list_id, product_uom_id, price FROM price_list_version_items
             WHERE version_id IN (?) ${productIds ? 'AND product_id IN (?)' : ''}`, productIds ? [drafts.map((draft) => draft.id), productIds] : [drafts.map((draft) => draft.id)])
                : Promise.resolve([]),
            published.length
                ? this.dataSource.query(`SELECT c.product_id, c.average_cost FROM price_list_version_costs c
             INNER JOIN price_list_versions v ON v.id = c.version_id
             WHERE c.version_id IN (?) AND c.average_cost > 0 ORDER BY v.published_at, v.number`, [published.map((version) => version.id)])
                : Promise.resolve([]),
            this.dataSource.query(`SELECT product_id, cost FROM (
           SELECT product_id, cost, ROW_NUMBER() OVER (PARTITION BY product_id ORDER BY created_at DESC, id DESC) AS position
           FROM price_update_purchase_cost_logs WHERE tenant_id = ?
         ) logs WHERE position <= 6 ORDER BY product_id, position`, [tenantId]),
            this.dataSource.query(`SELECT product_id, previous_cost AS cost FROM price_update_purchase_costs WHERE tenant_id = ? AND previous_cost > 0`, [tenantId]),
        ]);
        const uoms = await this.data.loadUoms(products.map((product) => product.id));
        const inUse = priceMap(prices);
        const inDraft = priceMap(drafted);
        const base = new Map(bases.map((row) => [row.product_id, Number(row.average_cost)]));
        const series = new Map();
        for (const log of logs)
            series.set(log.product_id, [...(series.get(log.product_id) ?? []), Number(log.cost)]);
        for (const { product_id, cost } of replaced) {
            const known = series.get(product_id) ?? [];
            if (new Set(known).size === 1)
                series.set(product_id, [...known, Number(cost)]);
        }
        const sourceOf = (id) => rules.get(id)?.source;
        return products.map((product) => {
            const rule = rules.get(product.id) ?? null;
            const costRule = rule ?? price_rule_util_1.PLAIN_COST_RULE;
            const units = uoms.get(product.id) ?? [];
            const baseFactor = units[0]?.factor ?? 1;
            const owner = (0, price_rule_util_1.costOwnerOf)(product.id, sourceOf);
            const bought = purchases.get(product.id) ?? [];
            const purchase = (0, price_rule_util_1.purchaseCostOf)(product.id, live, sourceOf);
            const perPresentation = bought.map((item) => item.base_cost * costRule.cost_divisor);
            const cost = purchase
                ? { amount: purchase.cost, source: 'compras', at: purchase.at, note: live.get(owner)?.note ?? null }
                : bought.length
                    ? { amount: perPresentation[0], source: 'orden_recibida', at: bought[0].purchased_at, note: null }
                    : null;
            const trend = (0, price_advice_util_1.costTrend)(purchase ? (series.get(owner) ?? []) : perPresentation);
            const earlier = purchase ? series.get(owner)?.find((value, index) => index > 0 && value !== series.get(owner)[0]) : perPresentation[1];
            const previous = base.get(product.id) ??
                (earlier != null && purchase ? (0, price_rule_util_1.purchaseCostOf)(product.id, new Map([[owner, { cost: earlier, at: purchase.at }]]), sourceOf)?.cost : earlier) ??
                null;
            const cells = lists.flatMap((list) => units.map((uom) => {
                const key = `${product.id}:${list.id}:${uom.id}`;
                const price = inUse.get(key) || null;
                const perUnit = cost ? (0, price_advice_util_1.unitCost)(cost.amount, costRule, uom.factor, baseFactor) : null;
                return {
                    list,
                    uom,
                    price,
                    draft_price: inDraft.get(key) || null,
                    unit_cost: perUnit,
                    margin: price == null ? null : (0, price_advice_util_1.marginOver)(price, perUnit),
                    cost_suspect: (0, price_advice_util_1.isCostUnitSuspect)(price, perUnit),
                    advice: cost
                        ? (0, price_advice_util_1.advisePrice)({
                            cost: cost.amount,
                            previous_cost: previous,
                            current_price: price,
                            requested_margin: options.margin,
                            product_margin: rule?.margins[rule.mirrors[list.id] ?? list.id],
                            list_margin: list.margin_percent,
                            target_margin: product.target_margin_percent == null ? null : Number(product.target_margin_percent),
                            rule: costRule,
                            uom_factor: uom.factor,
                            base_factor: baseFactor,
                            trend,
                        })
                        : null,
                };
            }));
            return {
                id: product.id,
                code: product.code,
                name: product.name,
                rule,
                uoms: units,
                cost_product_id: owner,
                cost,
                previous_cost: previous,
                trend,
                purchases: bought,
                cells,
            };
        });
    }
};
exports.PriceAgentDataService = PriceAgentDataService;
exports.PriceAgentDataService = PriceAgentDataService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        price_update_data_service_1.PriceUpdateDataService,
        price_rule_service_1.PriceRuleService])
], PriceAgentDataService);
const priceMap = (rows) => new Map(rows.map((row) => [`${row.product_id}:${row.price_list_id}:${row.product_uom_id}`, Number(row.price)]));
//# sourceMappingURL=price-agent-data.service.js.map