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
exports.PurchaseCostService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const typeorm_1 = require("typeorm");
const unit_amount_util_1 = require("../../../common/utils/unit-amount.util");
const price_list_versions_service_1 = require("./price-list-versions.service");
const price_rule_service_1 = require("./price-rule.service");
const price_update_data_service_1 = require("./price-update-data.service");
const HISTORY_SIZE = 30;
const FROM_SQL = `
  FROM products p
  LEFT JOIN price_update_product_rules r ON r.product_id = p.id AND r.tenant_id = p.tenant_id
  LEFT JOIN price_update_purchase_costs c ON c.product_id = p.id AND c.tenant_id = p.tenant_id
  LEFT JOIN users u ON u.id = c.updated_by
  WHERE p.tenant_id = ? AND p.is_active = 1 AND r.source_product_id IS NULL`;
const ROW_SQL = `
  SELECT p.id, COALESCE(NULLIF(TRIM(p.external_sku), ''), p.sku) AS code, p.name,
         r.cost_unit, r.cost_divisor, c.cost, c.previous_cost, c.note, c.updated_at,
         NULLIF(TRIM(CONCAT(IFNULL(u.first_name, ''), ' ', IFNULL(u.last_name, ''))), '') AS updated_by_name
  ${FROM_SQL}`;
const FILTER_SQL = {
    all: '',
    recent: 'AND c.updated_at >= NOW() - INTERVAL 1 DAY',
    up: 'AND c.cost > c.previous_cost',
    down: 'AND c.cost < c.previous_cost',
    missing: 'AND c.cost IS NULL',
};
let PurchaseCostService = class PurchaseCostService {
    dataSource;
    data;
    rules;
    versions;
    constructor(dataSource, data, rules, versions) {
        this.dataSource = dataSource;
        this.data = data;
        this.rules = rules;
        this.versions = versions;
    }
    async list(tenantId, query) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 40;
        const params = [tenantId];
        let where = FILTER_SQL[query.filter ?? 'all'];
        const search = query.search?.trim();
        if (search) {
            const term = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
            where += ` AND (p.name LIKE ? ESCAPE '\\\\' OR p.sku LIKE ? ESCAPE '\\\\' OR IFNULL(p.external_sku, '') LIKE ? ESCAPE '\\\\')`;
            params.push(term, term, term);
        }
        const [rows, totals, statRows, drafts] = await Promise.all([
            this.dataSource.query(`${ROW_SQL} ${where} ORDER BY p.name, p.id LIMIT ? OFFSET ?`, [
                ...params,
                limit,
                (page - 1) * limit,
            ]),
            this.dataSource.query(`SELECT COUNT(*) AS total ${FROM_SQL} ${where}`, params),
            this.dataSource.query(`SELECT COUNT(*) AS products,
                SUM(c.updated_at >= NOW() - INTERVAL 1 DAY) AS recent,
                SUM(c.cost > c.previous_cost) AS up,
                SUM(c.cost < c.previous_cost) AS down,
                SUM(c.cost IS NULL) AS missing ${FROM_SQL}`, [tenantId]),
            this.dataSource.query(`SELECT name FROM price_list_versions WHERE tenant_id = ? AND status = 'draft' LIMIT 1`, [tenantId]),
        ]);
        const stats = statRows[0] ?? {};
        return {
            data: await this.hydrate(tenantId, rows),
            meta: { page, limit, total: Number(totals[0]?.total ?? 0) },
            stats: {
                products: Number(stats.products ?? 0),
                recent: Number(stats.recent ?? 0),
                up: Number(stats.up ?? 0),
                down: Number(stats.down ?? 0),
                missing: Number(stats.missing ?? 0),
            },
            draft_name: drafts[0]?.name ?? null,
        };
    }
    async history(tenantId, productId) {
        const rows = await this.dataSource.query(`SELECT l.cost, l.note, l.created_at,
                NULLIF(TRIM(CONCAT(IFNULL(u.first_name, ''), ' ', IFNULL(u.last_name, ''))), '') AS created_by_name
         FROM price_update_purchase_cost_logs l
         LEFT JOIN users u ON u.id = l.created_by
         WHERE l.tenant_id = ? AND l.product_id = ?
         ORDER BY l.created_at DESC
         LIMIT ${HISTORY_SIZE}`, [tenantId, productId]);
        return rows.map((row) => ({ ...row, cost: Number(row.cost) }));
    }
    async save(tenantId, userId, productId, dto) {
        const cost = (0, unit_amount_util_1.roundUnitAmount)(dto.cost);
        await this.dataSource.transaction(async (manager) => {
            const products = await manager.query(`SELECT id FROM products WHERE id = ? AND tenant_id = ? FOR UPDATE`, [productId, tenantId]);
            if (!products.length)
                throw new common_1.NotFoundException('El producto no existe.');
            const rule = (await this.rules.load(tenantId, { productIds: [productId] }, manager)).get(productId);
            if (rule?.source) {
                throw new common_1.BadRequestException(`El costo de este producto sale de ${rule.source.name} (${rule.source.code}).`);
            }
            const [saved] = await manager.query(`SELECT cost, note FROM price_update_purchase_costs WHERE tenant_id = ? AND product_id = ?`, [tenantId, productId]);
            const note = dto.note === undefined ? (saved?.note ?? null) : dto.note?.trim() || null;
            const now = new Date();
            await manager.query(`INSERT INTO price_update_purchase_costs
           (id, tenant_id, product_id, cost, previous_cost, note, updated_by, updated_at)
         VALUES (?, ?, ?, ?, NULL, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           previous_cost = IF(cost = VALUES(cost), previous_cost, cost),
           cost = VALUES(cost), note = VALUES(note),
           updated_by = VALUES(updated_by), updated_at = VALUES(updated_at)`, [(0, crypto_1.randomUUID)(), tenantId, productId, cost, note, userId, now]);
            await manager.query(`INSERT INTO price_update_purchase_cost_logs (id, tenant_id, product_id, cost, note, created_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`, [(0, crypto_1.randomUUID)(), tenantId, productId, cost, note, userId, now]);
            const noteChanged = note !== (saved?.note ?? null);
            await this.versions.applyPurchaseCost(manager, tenantId, productId, {
                cost,
                at: now,
                note: noteChanged ? note : undefined,
            });
        });
        const rows = await this.dataSource.query(`${ROW_SQL} AND p.id = ?`, [tenantId, productId]);
        const [row] = await this.hydrate(tenantId, rows);
        if (!row)
            throw new common_1.NotFoundException('El producto está inactivo.');
        return row;
    }
    async hydrate(tenantId, rows) {
        if (!rows.length)
            return [];
        const ids = rows.map((row) => row.id);
        const linked = [...(await this.rules.load(tenantId, { sourceIds: ids })).values()];
        const linkedIds = linked.map((rule) => rule.product_id);
        const uoms = await this.data.loadUoms([...ids, ...linkedIds]);
        const names = linkedIds.length
            ? await this.dataSource.query(`SELECT id, name, COALESCE(NULLIF(TRIM(external_sku), ''), sku) AS code FROM products WHERE id IN (?)`, [linkedIds])
            : [];
        const nameById = new Map(names.map((item) => [item.id, item]));
        const unitOf = (id) => uoms.get(id)?.[0]?.name ?? '';
        return rows.map((row) => ({
            id: row.id,
            code: row.code,
            name: row.name,
            unit: unitOf(row.id),
            cost_unit: row.cost_unit,
            cost_divisor: Number(row.cost_divisor ?? 1) || 1,
            cost: row.cost == null ? null : Number(row.cost),
            previous_cost: row.previous_cost == null ? null : Number(row.previous_cost),
            note: row.note,
            updated_at: row.updated_at,
            updated_by_name: row.updated_by_name,
            dependents: linked.flatMap((rule) => {
                const product = nameById.get(rule.product_id);
                if (!product || rule.source?.product_id !== row.id)
                    return [];
                return [{ ...product, unit: unitOf(product.id), operation: rule.source.operation, value: rule.source.value }];
            }),
        }));
    }
};
exports.PurchaseCostService = PurchaseCostService;
exports.PurchaseCostService = PurchaseCostService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        price_update_data_service_1.PriceUpdateDataService,
        price_rule_service_1.PriceRuleService,
        price_list_versions_service_1.PriceListVersionsService])
], PurchaseCostService);
//# sourceMappingURL=purchase-cost.service.js.map