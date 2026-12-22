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
exports.PriceRuleService = void 0;
exports.writeKey = writeKey;
exports.largestUom = largestUom;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const typeorm_1 = require("typeorm");
const price_rule_util_1 = require("../utils/price-rule.util");
const price_update_data_service_1 = require("./price-update-data.service");
const MAX_DEPTH = 5;
let PriceRuleService = class PriceRuleService {
    dataSource;
    data;
    constructor(dataSource, data) {
        this.dataSource = dataSource;
        this.data = data;
    }
    async load(tenantId, filter = {}, db = this.dataSource) {
        const where = ['r.tenant_id = ?'];
        const params = [tenantId];
        if (filter.productIds) {
            if (!filter.productIds.length)
                return new Map();
            where.push('r.product_id IN (?)');
            params.push(filter.productIds);
        }
        if (filter.sourceIds) {
            if (!filter.sourceIds.length)
                return new Map();
            where.push('r.source_product_id IN (?)');
            params.push(filter.sourceIds);
        }
        const rows = await db.query(`SELECT r.product_id, r.cost_unit, r.cost_divisor, r.rounding, r.margins, r.mirrors,
              r.source_product_id, r.source_operation, r.source_value,
              s.name AS source_name, COALESCE(NULLIF(TRIM(s.external_sku), ''), s.sku) AS source_code
       FROM price_update_product_rules r
       LEFT JOIN products s ON s.id = r.source_product_id AND s.tenant_id = r.tenant_id
       WHERE ${where.join(' AND ')}`, params);
        return new Map(rows.map((row) => [row.product_id, toRule(row)]));
    }
    async save(manager, tenantId, productId, current, changes) {
        const rule = current
            ? { ...current, margins: { ...current.margins } }
            : { product_id: productId, cost_unit: null, cost_divisor: 1, rounding: 'cost_unit', margins: {}, mirrors: {}, source: null };
        if (changes.cost_unit !== undefined)
            rule.cost_unit = changes.cost_unit?.trim() || null;
        if (changes.cost_divisor !== undefined)
            rule.cost_divisor = changes.cost_divisor;
        if (changes.source_value !== undefined && rule.source) {
            rule.source = { ...rule.source, value: changes.source_value };
        }
        for (const margin of changes.margins ?? []) {
            if (margin.margin_percent == null)
                delete rule.margins[margin.price_list_id];
            else
                rule.margins[margin.price_list_id] = margin.margin_percent;
        }
        await manager.query(`INSERT INTO price_update_product_rules
         (id, tenant_id, product_id, cost_unit, cost_divisor, rounding, margins, mirrors)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         cost_unit = VALUES(cost_unit), cost_divisor = VALUES(cost_divisor), margins = VALUES(margins),
         source_value = IF(source_product_id IS NULL, NULL, COALESCE(?, source_value))`, [
            (0, crypto_1.randomUUID)(),
            tenantId,
            productId,
            rule.cost_unit,
            rule.cost_divisor,
            rule.rounding,
            JSON.stringify(rule.margins),
            JSON.stringify(rule.mirrors),
            rule.source?.value ?? null,
        ]);
        return rule;
    }
    marginWrites(productId, cost, rule, lists, uoms) {
        if (rule?.source)
            return [];
        const writes = [];
        for (const list of lists) {
            if (rule?.mirrors[list.id])
                continue;
            const margin = rule?.margins[list.id] ?? list.margin_percent;
            if (margin == null)
                continue;
            for (const uom of uoms) {
                writes.push({
                    product_id: productId,
                    price_list_id: list.id,
                    product_uom_id: uom.id,
                    price: (0, price_rule_util_1.priceFromCost)(cost, margin, rule ?? price_rule_util_1.PLAIN_COST_RULE, uom.factor, uoms[0]?.factor ?? 1),
                });
            }
        }
        return writes;
    }
    withMirrors(writes, rule, allowed, fixed = new Set()) {
        const mirrors = Object.entries(rule?.mirrors ?? {});
        if (!mirrors.length)
            return writes;
        const result = new Map(writes.map((write) => [writeKey(write), write]));
        for (const [target, source] of mirrors) {
            if (!allowed.has(target))
                continue;
            for (const write of writes) {
                if (write.price_list_id !== source)
                    continue;
                const copy = { ...write, price_list_id: target };
                if (!fixed.has(writeKey(copy)))
                    result.set(writeKey(copy), copy);
            }
        }
        return [...result.values()];
    }
    async cascade(manager, tenantId, versionId, allowed, seedWrites, seedCosts) {
        const all = [];
        const allCosts = new Map();
        const seen = new Set([...seedWrites.map((write) => write.product_id), ...seedCosts.keys()]);
        let writes = seedWrites;
        let costs = seedCosts;
        for (let depth = 0; depth < MAX_DEPTH; depth += 1) {
            const sources = [...new Set([...writes.map((write) => write.product_id), ...costs.keys()])];
            const rules = [...(await this.load(tenantId, { sourceIds: sources }, manager)).values()].filter((rule) => !seen.has(rule.product_id));
            if (!rules.length)
                break;
            const ids = rules.map((rule) => rule.product_id);
            const present = await manager.query(`SELECT product_id FROM price_list_version_costs WHERE version_id = ? AND product_id IN (?)`, [versionId, ids]);
            const inVersion = new Set(present.map((row) => row.product_id));
            const uoms = await this.data.loadUoms([...new Set([...sources, ...ids])], manager);
            const nextWrites = [];
            const nextCosts = new Map();
            for (const rule of rules) {
                seen.add(rule.product_id);
                const source = rule.source;
                if (!source || !inVersion.has(rule.product_id))
                    continue;
                const cost = costs.get(source.product_id);
                if (cost != null) {
                    nextCosts.set(rule.product_id, source.operation === 'add' ? cost : (0, price_rule_util_1.fromSource)(cost, source.operation, source.value));
                }
                const sourceUom = largestUom(uoms.get(source.product_id) ?? []);
                const own = uoms.get(rule.product_id) ?? [];
                const baseFactor = own[0]?.factor ?? 1;
                const derived = [];
                for (const write of writes) {
                    if (write.product_id !== source.product_id || write.product_uom_id !== sourceUom?.id)
                        continue;
                    const price = (0, price_rule_util_1.fromSource)(write.price, source.operation, source.value);
                    for (const uom of own) {
                        derived.push({
                            product_id: rule.product_id,
                            price_list_id: write.price_list_id,
                            product_uom_id: uom.id,
                            price: Number((price * (uom.factor / baseFactor)).toFixed(4)),
                        });
                    }
                }
                nextWrites.push(...this.withMirrors(derived, rule, allowed));
            }
            all.push(...nextWrites);
            for (const [id, cost] of nextCosts)
                allCosts.set(id, cost);
            writes = nextWrites;
            costs = nextCosts;
        }
        return { writes: all, costs: allCosts };
    }
};
exports.PriceRuleService = PriceRuleService;
exports.PriceRuleService = PriceRuleService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        price_update_data_service_1.PriceUpdateDataService])
], PriceRuleService);
function writeKey(write) {
    return `${write.product_id}:${write.price_list_id}:${write.product_uom_id}`;
}
function largestUom(uoms) {
    return uoms.reduce((largest, uom) => (!largest || uom.factor > largest.factor ? uom : largest), null);
}
function toRule(row) {
    return {
        product_id: row.product_id,
        cost_unit: row.cost_unit,
        cost_divisor: Number(row.cost_divisor) || 1,
        rounding: row.rounding,
        margins: jsonObject(row.margins),
        mirrors: jsonObject(row.mirrors),
        source: row.source_product_id && row.source_operation && row.source_name != null
            ? {
                product_id: row.source_product_id,
                name: row.source_name,
                code: row.source_code ?? '',
                operation: row.source_operation,
                value: Number(row.source_value) || 0,
            }
            : null,
    };
}
function jsonObject(value) {
    const parsed = typeof value === 'string' && value ? JSON.parse(value) : value;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
}
//# sourceMappingURL=price-rule.service.js.map