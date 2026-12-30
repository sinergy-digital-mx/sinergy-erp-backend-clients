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
exports.PriceListVersionsService = void 0;
exports.outdatedLists = outdatedLists;
exports.jsonIds = jsonIds;
exports.dateOnly = dateOnly;
exports.todayText = todayText;
exports.scheduledStamp = scheduledStamp;
exports.defaultVersionName = defaultVersionName;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const typeorm_1 = require("typeorm");
const price_list_service_1 = require("../../products/price-list.service");
const unit_amount_util_1 = require("../../../common/utils/unit-amount.util");
const fiscal_tax_policy_util_1 = require("../../billing/utils/fiscal-tax-policy.util");
const price_rule_util_1 = require("../utils/price-rule.util");
const effective_date_util_1 = require("../utils/effective-date.util");
const price_update_util_1 = require("../utils/price-update.util");
const price_rule_service_1 = require("./price-rule.service");
const price_update_data_service_1 = require("./price-update-data.service");
const purchase_cost_service_1 = require("./purchase-cost.service");
const ALL_LISTS = 'all';
const PRICE_HISTORY_SIZE = 12;
const COST_EPSILON = 0.0001;
const CHUNK = 400;
const COST_PENDING_SQL = `EXISTS (
  SELECT 1 FROM price_update_purchase_costs live
  LEFT JOIN price_update_product_rules lr ON lr.product_id = live.product_id AND lr.tenant_id = live.tenant_id
  WHERE live.product_id = c.product_id AND lr.source_product_id IS NULL
    AND (c.purchase_cost IS NULL OR ABS(live.cost - c.purchase_cost) > ${COST_EPSILON}))`;
const COST_TREND_SQL = `(CASE
  WHEN c.previous_average_cost IS NOT NULL AND c.average_cost IS NOT NULL
    AND ABS(c.average_cost - c.previous_average_cost) > ${COST_EPSILON}
    THEN c.average_cost - c.previous_average_cost
  ELSE c.cost_1 - c.cost_2 END)`;
let PriceListVersionsService = class PriceListVersionsService {
    dataSource;
    data;
    priceLists;
    rules;
    purchaseCosts;
    constructor(dataSource, data, priceLists, rules, purchaseCosts) {
        this.dataSource = dataSource;
        this.data = data;
        this.priceLists = priceLists;
        this.rules = rules;
        this.purchaseCosts = purchaseCosts;
    }
    async list(tenantId, query) {
        const params = [tenantId];
        let statusSql = '';
        if (query.status) {
            statusSql = 'AND v.status = ?';
            params.push(query.status);
        }
        const [data, priceLists, counts] = await Promise.all([
            this.summaryQuery(`v.tenant_id = ? ${statusSql}`, params),
            this.data.loadLists(tenantId, { activeOnly: true }),
            this.data.countPricedProducts(tenantId),
        ]);
        return {
            data,
            price_lists: priceLists.map((list) => ({ ...list, product_count: counts.get(list.id) ?? 0 })),
        };
    }
    async detail(tenantId, versionId) {
        const record = await this.findVersion(tenantId, versionId);
        const [summary] = await this.summaryQuery('v.id = ? AND v.tenant_id = ?', [
            versionId,
            tenantId,
        ]);
        const listIds = jsonIds(record.price_list_ids);
        const editable = new Set(this.editableIds(record));
        const lists = await this.data.loadLists(tenantId, { ids: listIds });
        const perList = (await this.dataSource.query(`SELECT price_list_id,
              SUM(CASE WHEN price > 0 THEN 1 ELSE 0 END) AS price_count,
              SUM(CASE WHEN previous_price IS NULL OR ABS(price - previous_price) > ${COST_EPSILON} THEN 1 ELSE 0 END) AS changed_count
       FROM price_list_version_items
       WHERE version_id = ?
       GROUP BY price_list_id`, [versionId]));
        const byList = new Map(perList.map((row) => [row.price_list_id, row]));
        const stats = await this.sheetStats(versionId, record.status === 'draft');
        const productMargins = new Map();
        for (const rule of (await this.rules.load(tenantId)).values()) {
            if (rule.source)
                continue;
            for (const id of new Set([...Object.keys(rule.margins), ...Object.keys(rule.mirrors)])) {
                productMargins.set(id, (productMargins.get(id) ?? 0) + 1);
            }
        }
        let available = [];
        if (record.status === 'draft') {
            const taken = await this.draftsByList(tenantId);
            available = (await this.data.loadLists(tenantId, { activeOnly: true }))
                .filter((list) => !listIds.includes(list.id))
                .map((list) => ({ ...list, draft: taken.get(list.id) ?? null }));
        }
        return {
            version: summary,
            lists: lists.map((list) => ({
                ...list,
                editable: record.status === 'draft' && editable.has(list.id),
                price_count: Number(byList.get(list.id)?.price_count ?? 0),
                changed_count: Number(byList.get(list.id)?.changed_count ?? 0),
                product_margins: productMargins.get(list.id) ?? 0,
            })),
            available_lists: available,
            stats,
        };
    }
    async createDraft(tenantId, userId, dto) {
        const id = await this.dataSource.transaction(async (manager) => {
            await this.lockLists(manager, tenantId);
            const chosen = [...new Set(dto.editable_list_ids ?? [])];
            if (!chosen.length)
                throw new common_1.BadRequestException('Elige al menos una lista.');
            const lists = await this.data.loadLists(tenantId, { ids: chosen, activeOnly: true }, manager);
            if (lists.length !== chosen.length) {
                throw new common_1.BadRequestException('Una de las listas ya no existe o está inactiva. Vuelve a elegirlas.');
            }
            await this.assertListsFree(manager, tenantId, lists);
            const listIds = lists.map((list) => list.id);
            const validFrom = dto.valid_from ? dateOnly(dto.valid_from) : todayText();
            const validTo = dto.valid_to ? dateOnly(dto.valid_to) : addDays(validFrom, 6);
            assertRange(validFrom, validTo);
            const numberRows = await manager.query(`SELECT COALESCE(MAX(number), 0) + 1 AS next FROM price_list_versions WHERE tenant_id = ?`, [tenantId]);
            const number = Number(numberRows[0]?.next ?? 1);
            const baseIds = await this.publishedVersionByList(manager, tenantId, listIds);
            const baseId = [...baseIds.values()][0] ?? null;
            const name = dto.name?.trim() || defaultVersionName(validFrom);
            const versionId = (0, crypto_1.randomUUID)();
            await manager.query(`INSERT INTO price_list_versions (
           id, tenant_id, number, name, status, valid_from, valid_from_time, valid_to, notes,
           price_list_ids, editable_list_ids, base_version_id, created_by, created_at, updated_at
         ) VALUES (?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`, [
                versionId,
                tenantId,
                number,
                name,
                validFrom,
                dto.valid_from_time || null,
                validTo,
                dto.notes?.trim() || null,
                JSON.stringify(listIds),
                JSON.stringify(listIds),
                baseId,
                userId,
            ]);
            await this.seedProducts(manager, tenantId, versionId, listIds);
            await this.seedItems(manager, versionId, listIds);
            await this.snapshotCosts(manager, tenantId, versionId, null);
            return versionId;
        });
        return this.detail(tenantId, id);
    }
    async update(tenantId, versionId, dto) {
        const record = await this.findVersion(tenantId, versionId);
        const sets = [];
        const params = [];
        if (dto.name !== undefined) {
            const name = dto.name.trim();
            if (!name)
                throw new common_1.BadRequestException('El nombre no puede ir vacío.');
            sets.push('name = ?');
            params.push(name);
        }
        if (dto.notes !== undefined) {
            sets.push('notes = ?');
            params.push(dto.notes?.trim() || null);
        }
        if (dto.valid_from !== undefined || dto.valid_from_time !== undefined || dto.valid_to !== undefined) {
            this.assertDraft(record);
            const from = dto.valid_from !== undefined ? nullableDate(dto.valid_from) : record.valid_from;
            const to = dto.valid_to !== undefined ? nullableDate(dto.valid_to) : record.valid_to;
            if (from && to)
                assertRange(dateOnly(from), dateOnly(to));
            const time = dto.valid_from_time !== undefined ? dto.valid_from_time : record.valid_from_time;
            sets.push('valid_from = ?', 'valid_from_time = ?', 'valid_to = ?');
            params.push(from ? dateOnly(from) : null, (from && time) || null, to ? dateOnly(to) : null);
        }
        if (sets.length) {
            await this.dataSource.query(`UPDATE price_list_versions SET ${sets.join(', ')}, updated_at = NOW() WHERE id = ?`, [...params, versionId]);
        }
        return this.detail(tenantId, versionId);
    }
    async addList(tenantId, versionId, dto) {
        const record = await this.findVersion(tenantId, versionId);
        this.assertDraft(record);
        let listId;
        if (dto.price_list_id) {
            const [list] = await this.data.loadLists(tenantId, { ids: [dto.price_list_id] });
            if (!list || !list.is_active)
                throw new common_1.NotFoundException('La lista no existe o está inactiva.');
            listId = list.id;
        }
        else {
            const name = dto.name?.trim();
            if (!name)
                throw new common_1.BadRequestException('Escribe el nombre de la lista.');
            const created = await this.priceLists.create({ name, margin_percent: dto.margin_percent ?? null }, tenantId);
            listId = created.id;
        }
        await this.dataSource.transaction(async (manager) => {
            await this.lockLists(manager, tenantId);
            await this.lockDraft(manager, versionId);
            await this.assertListsFree(manager, tenantId, await this.data.loadLists(tenantId, { ids: [listId] }, manager), versionId);
            const ids = await this.versionListIds(manager, versionId);
            if (ids.includes(listId))
                return;
            await this.saveVersionLists(manager, versionId, [...ids, listId]);
            const added = await this.seedProducts(manager, tenantId, versionId, [listId]);
            await this.seedItems(manager, versionId, [listId]);
            if (added.length)
                await this.snapshotCosts(manager, tenantId, versionId, added);
            await this.priceAddedList(manager, tenantId, versionId, listId, new Set(added));
        });
        return this.detail(tenantId, versionId);
    }
    async removeList(tenantId, versionId, listId) {
        this.assertDraft(await this.findVersion(tenantId, versionId));
        await this.dataSource.transaction(async (manager) => {
            await this.lockDraft(manager, versionId);
            const ids = await this.versionListIds(manager, versionId);
            if (!ids.includes(listId))
                throw new common_1.NotFoundException('La lista no está en este borrador.');
            if (ids.length === 1) {
                throw new common_1.BadRequestException('Es la única lista del borrador. Si ya no lo necesitas, descártalo.');
            }
            await this.saveVersionLists(manager, versionId, ids.filter((id) => id !== listId));
            const products = await manager.query(`SELECT DISTINCT product_id FROM price_list_version_items WHERE version_id = ? AND price_list_id = ?`, [versionId, listId]);
            await manager.query(`DELETE FROM price_list_version_items WHERE version_id = ? AND price_list_id = ?`, [
                versionId,
                listId,
            ]);
            if (products.length) {
                await manager.query(`UPDATE price_list_version_costs c SET c.is_reference = 1
           WHERE c.version_id = ? AND c.product_id IN (?)
             AND NOT EXISTS (
               SELECT 1 FROM price_list_version_items i
               WHERE i.version_id = c.version_id AND i.product_id = c.product_id
             )`, [versionId, products.map((row) => row.product_id)]);
            }
            await this.syncReferences(manager, tenantId, versionId);
        });
        return this.detail(tenantId, versionId);
    }
    async productOptions(tenantId, versionId, search) {
        this.assertDraft(await this.findVersion(tenantId, versionId));
        const words = search.split(/\s+/).filter(Boolean).slice(0, 6);
        if (!words.length)
            return [];
        return this.dataSource.query(`SELECT p.id, COALESCE(NULLIF(TRIM(p.external_sku), ''), p.sku) AS code, p.name
       FROM products p
       WHERE p.tenant_id = ? AND p.is_active = 1
         AND ${words.map(() => `CONCAT_WS(' ', p.name, p.sku, p.external_sku) LIKE ?`).join(' AND ')}
         AND NOT EXISTS (
           SELECT 1 FROM price_list_version_costs c
           WHERE c.version_id = ? AND c.product_id = p.id AND c.is_reference = 0
         )
       ORDER BY CHAR_LENGTH(p.name), p.name LIMIT 20`, [tenantId, ...words.map((word) => `%${word.replace(/[\\%_]/g, '\\$&')}%`), versionId]);
    }
    async addProduct(tenantId, versionId, productId) {
        await this.ensureProduct(tenantId, versionId, productId);
        return this.loadRow(tenantId, versionId, productId);
    }
    async ensureProduct(tenantId, versionId, productId) {
        this.assertDraft(await this.findVersion(tenantId, versionId));
        await this.dataSource.transaction(async (manager) => {
            await this.lockDraft(manager, versionId);
            const [visible] = await manager.query(`SELECT id FROM price_list_version_costs WHERE version_id = ? AND product_id = ? AND is_reference = 0`, [versionId, productId]);
            if (visible)
                return;
            const [product] = await manager.query(`SELECT id FROM products WHERE id = ? AND tenant_id = ? AND is_active = 1`, [productId, tenantId]);
            if (!product)
                throw new common_1.NotFoundException('El producto no existe o está inactivo.');
            const added = await this.includeProducts(manager, tenantId, versionId, [productId]);
            if (added.length)
                await this.snapshotCosts(manager, tenantId, versionId, added);
        });
    }
    async updateList(tenantId, versionId, listId, dto) {
        const record = await this.findVersion(tenantId, versionId);
        this.assertDraft(record);
        if (!jsonIds(record.price_list_ids).includes(listId)) {
            throw new common_1.NotFoundException('La lista no está en este borrador.');
        }
        const changes = {};
        if (dto.name !== undefined) {
            const name = dto.name.trim();
            if (!name)
                throw new common_1.BadRequestException('El nombre no puede ir vacío.');
            changes.name = name;
        }
        if (dto.margin_percent !== undefined)
            changes.margin_percent = dto.margin_percent;
        if (Object.keys(changes).length)
            await this.priceLists.update(listId, changes, tenantId);
        return this.detail(tenantId, versionId);
    }
    async discard(tenantId, versionId) {
        const record = await this.findVersion(tenantId, versionId);
        this.assertDraft(record);
        await this.dataSource.transaction(async (manager) => {
            await this.lockDraft(manager, versionId);
            await manager.query(`DELETE FROM price_list_versions WHERE id = ?`, [versionId]);
        });
        return { deleted: true };
    }
    async refresh(tenantId, versionId) {
        const record = await this.findVersion(tenantId, versionId);
        this.assertDraft(record);
        const counts = await this.dataSource.transaction(async (manager) => {
            await this.lockDraft(manager, versionId);
            const listIds = await this.versionListIds(manager, versionId);
            const added = await this.seedProducts(manager, tenantId, versionId, listIds);
            const addedPrices = await this.seedItems(manager, versionId, listIds);
            await this.snapshotCosts(manager, tenantId, versionId, null);
            return { addedProducts: added.length, addedPrices };
        });
        return {
            detail: await this.detail(tenantId, versionId),
            added_products: counts.addedProducts,
            added_prices: counts.addedPrices,
        };
    }
    async sheet(tenantId, versionId, query) {
        const record = await this.findVersion(tenantId, versionId);
        const isDraft = record.status === 'draft';
        const page = query.page ?? 1;
        const limit = query.limit ?? 40;
        const { whereSql, params } = this.sheetWhere(versionId, query, isDraft);
        const countRows = await this.dataSource.query(`SELECT COUNT(*) AS total
       FROM price_list_version_costs c
       INNER JOIN products p ON p.id = c.product_id
       WHERE ${whereSql}`, params);
        const total = Number(countRows[0]?.total ?? 0);
        const rows = (await this.dataSource.query(`SELECT p.id, p.sku, p.external_sku, p.name, p.is_active,
              c.product_id, c.cost_1, c.cost_2, c.average_cost, c.average_is_manual,
              c.previous_average_cost, c.note, c.purchase_cost, c.purchase_cost_at, c.purchase_1_folio, c.purchase_1_at,
              c.purchase_2_folio, c.purchase_2_at
       FROM price_list_version_costs c
       INNER JOIN products p ON p.id = c.product_id
       WHERE ${whereSql}
       ORDER BY p.name ASC
       LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]));
        const data = await this.hydrateRows(tenantId, versionId, rows, isDraft);
        return { data, meta: { page, limit, total } };
    }
    async updateRow(tenantId, versionId, productId, dto) {
        const record = await this.findVersion(tenantId, versionId);
        this.assertDraft(record);
        const { note, prices, ...others } = dto;
        if (note === undefined && !prices?.length && Object.values(others).every((value) => value === undefined)) {
            throw new common_1.BadRequestException('Indica un costo o al menos un precio.');
        }
        const versionLists = new Set(jsonIds(record.price_list_ids));
        if (dto.margins?.some((margin) => !versionLists.has(margin.price_list_id))) {
            throw new common_1.BadRequestException('Esa lista no está en este borrador.');
        }
        await this.dataSource.transaction(async (manager) => {
            await this.lockDraft(manager, versionId);
            await this.writeRow(manager, tenantId, record, productId, dto);
        });
        return this.loadRow(tenantId, versionId, productId);
    }
    async pullCost(tenantId, versionId, productId) {
        const record = await this.findVersion(tenantId, versionId);
        this.assertDraft(record);
        await this.dataSource.transaction(async (manager) => {
            await this.lockDraft(manager, versionId);
            const live = (await this.data.loadPurchaseCosts(tenantId, manager)).get(productId);
            if (!live)
                throw new common_1.BadRequestException('Compras no ha capturado el costo de este producto.');
            await this.writeRow(manager, tenantId, record, productId, { average_cost: live.cost }, { cost: live.cost, at: live.at });
        });
        return this.loadRow(tenantId, versionId, productId);
    }
    async writeRow(manager, tenantId, record, productId, dto, purchase = null) {
        const versionId = record.id;
        const editable = new Set(this.editableIds(record));
        const ruleChanges = {
            cost_unit: dto.cost_unit,
            cost_divisor: dto.cost_divisor,
            source_value: dto.source_value,
            margins: dto.margins,
        };
        const touchesRule = Object.values(ruleChanges).some((value) => value !== undefined);
        const touchesCost = dto.average_cost !== undefined || dto.cost_1 !== undefined || dto.cost_2 !== undefined;
        const manual = dto.prices ?? [];
        const costRows = await manager.query(`SELECT * FROM price_list_version_costs WHERE version_id = ? AND product_id = ? FOR UPDATE`, [versionId, productId]);
        const cost = costRows[0];
        if (!cost)
            throw new common_1.NotFoundException('El producto no está en esta versión.');
        const beforeRule = (await this.rules.load(tenantId, { productIds: [productId] }, manager)).get(productId) ?? null;
        const rule = touchesRule
            ? await this.rules.save(manager, tenantId, productId, beforeRule, ruleChanges)
            : beforeRule;
        const divisor = rule?.cost_divisor ?? 1;
        if (dto.note !== undefined) {
            await manager.query(`UPDATE price_list_version_costs SET note = ? WHERE version_id = ? AND product_id = ?`, [dto.note?.trim() || null, versionId, productId]);
        }
        const before = toNumber(cost.average_cost);
        let average = before;
        if (touchesCost) {
            if (rule?.source && dto.average_cost !== undefined) {
                throw new common_1.BadRequestException(`El costo de este producto sale de ${rule.source.name}.`);
            }
            const cost1 = dto.cost_1 !== undefined ? nullableAmount(dto.cost_1) : toNumber(cost.cost_1);
            const cost2 = dto.cost_2 !== undefined ? nullableAmount(dto.cost_2) : toNumber(cost.cost_2);
            const purchaseCost = purchase?.cost ?? toNumber(cost.purchase_cost);
            const automatic = purchaseCost ?? (0, price_update_util_1.automaticBaseCost)(toNumber(cost.previous_average_cost), perPresentation(cost1, divisor), perPresentation(cost2, divisor));
            let averageManual = isTrue(cost.average_is_manual);
            if (dto.average_cost != null) {
                average = (0, unit_amount_util_1.roundUnitAmount)(dto.average_cost);
                averageManual = purchaseCost == null || Math.abs(average - purchaseCost) > COST_EPSILON;
            }
            else {
                if (dto.average_cost === null)
                    averageManual = false;
                if (!averageManual)
                    average = automatic;
            }
            await manager.query(`UPDATE price_list_version_costs
         SET cost_1 = ?, cost_2 = ?, average_cost = ?, average_is_manual = ?,
             purchase_cost = ?, purchase_cost_at = COALESCE(?, purchase_cost_at)
         WHERE version_id = ? AND product_id = ?`, [cost1, cost2, average, averageManual ? 1 : 0, purchaseCost, purchase?.at ?? null, versionId, productId]);
        }
        const uoms = (await this.data.loadUoms([productId], manager)).get(productId) ?? [];
        const costChanged = average != null && (before == null || Math.abs(average - before) > COST_EPSILON);
        const divisorChanged = divisor !== (beforeRule?.cost_divisor ?? 1);
        const sourceChanged = !!rule?.source && rule.source.value !== beforeRule?.source?.value;
        const writes = new Map();
        if (average != null && (costChanged || divisorChanged)) {
            const lists = await this.data.loadLists(tenantId, { ids: [...editable] }, manager);
            for (const write of this.rules.marginWrites(productId, average, rule, lists, uoms)) {
                writes.set((0, price_rule_service_1.writeKey)(write), write);
            }
        }
        if (sourceChanged && rule?.source) {
            for (const write of await this.sourceWrites(manager, versionId, rule, editable, uoms)) {
                writes.set((0, price_rule_service_1.writeKey)(write), write);
            }
        }
        const linkedSeed = new Map((costChanged || purchase) && average != null ? [[productId, average]] : []);
        if (sourceChanged && rule?.source && rule.source.operation !== 'add') {
            const { operation, value } = rule.source;
            const [origin] = await manager.query(`SELECT average_cost, purchase_cost FROM price_list_version_costs WHERE version_id = ? AND product_id = ?`, [versionId, rule.source.product_id]);
            const [base, purchased] = [toNumber(origin?.average_cost), toNumber(origin?.purchase_cost)].map((amount) => amount == null ? null : (0, price_rule_util_1.fromSource)(amount, operation, value));
            await manager.query(`UPDATE price_list_version_costs SET average_cost = ?, purchase_cost = ?, average_is_manual = ?
         WHERE version_id = ? AND product_id = ?`, [base, purchased, base != null && differs(base, purchased) ? 1 : 0, versionId, productId]);
            if (base != null)
                linkedSeed.set(productId, base);
        }
        const uomIds = new Set(uoms.map((uom) => uom.id));
        const fixed = new Set();
        for (const price of manual) {
            if (!editable.has(price.price_list_id)) {
                throw new common_1.BadRequestException('Esa lista no se modifica en este borrador.');
            }
            if (!uomIds.has(price.product_uom_id)) {
                throw new common_1.BadRequestException('Esa unidad no pertenece al producto.');
            }
            const write = { ...price, product_id: productId, price: (0, unit_amount_util_1.roundUnitAmount)(price.price) };
            writes.set((0, price_rule_service_1.writeKey)(write), write);
            fixed.add((0, price_rule_service_1.writeKey)(write));
        }
        const asked = new Set([
            ...manual.map((price) => pairKey(productId, price.price_list_id)),
            ...(dto.margins ?? [])
                .filter((margin) => margin.margin_percent != null)
                .map((margin) => pairKey(productId, margin.price_list_id)),
        ]);
        const own = this.rules.withMirrors([...writes.values()], rule, editable, fixed);
        const linked = await this.rules.cascade(manager, tenantId, versionId, editable, own, linkedSeed);
        await this.upsertItems(manager, versionId, await this.onlyPriced(manager, versionId, [...own, ...linked.writes], asked));
        await this.saveLinkedCosts(manager, versionId, linked.costs, purchase?.at ?? null);
    }
    async applyMargins(tenantId, versionId, dto) {
        const record = await this.findVersion(tenantId, versionId);
        this.assertDraft(record);
        const editable = this.editableIds(record);
        const target = dto.list_ids?.length
            ? editable.filter((listId) => dto.list_ids.includes(listId))
            : editable;
        const rules = await this.rules.load(tenantId);
        const withProductMargin = new Set([...rules.values()].flatMap((rule) => [...Object.keys(rule.margins), ...Object.keys(rule.mirrors)]));
        const lists = (await this.data.loadLists(tenantId, { ids: target })).filter((list) => list.margin_percent != null || withProductMargin.has(list.id));
        if (!lists.length) {
            throw new common_1.BadRequestException('Ninguna de las listas que modificas tiene margen. Asígnalo en Gestionar listas de precios.');
        }
        let updated = 0;
        await this.dataSource.transaction(async (manager) => {
            await this.lockDraft(manager, versionId);
            for (const list of lists.filter((item) => item.margin_percent != null)) {
                const result = await manager.query(`INSERT INTO price_list_version_items (
             id, version_id, product_id, price_list_id, product_uom_id, price, previous_price, updated_at
           )
           SELECT UUID(), c.version_id, c.product_id, ?, pu.id,
                  ROUND(c.average_cost * (IF(pu.factor > 0, pu.factor, 1) / bf.base_factor) * (1 + ? / 100), 4),
                  NULL, NOW()
           FROM price_list_version_costs c
           INNER JOIN product_uoms pu ON pu.product_id = c.product_id
           INNER JOIN (
             SELECT product_id,
                    COALESCE(
                      MIN(CASE WHEN is_base = 1 AND factor > 0 THEN factor END),
                      MIN(CASE WHEN factor > 0 THEN factor END),
                      1
                    ) AS base_factor
             FROM product_uoms
             GROUP BY product_id
           ) bf ON bf.product_id = c.product_id
           WHERE c.version_id = ? AND c.average_cost IS NOT NULL
             AND NOT EXISTS (
               SELECT 1 FROM price_update_product_rules r
               WHERE r.tenant_id = ? AND r.product_id = c.product_id
             )
             AND EXISTS (
               SELECT 1 FROM price_list_version_items x
               WHERE x.version_id = c.version_id AND x.product_id = c.product_id
                 AND x.price_list_id = ? AND x.price > 0
             )
           ON DUPLICATE KEY UPDATE price = VALUES(price), updated_at = NOW()`, [list.id, list.margin_percent, versionId, tenantId, list.id]);
                updated += Number(result?.affectedRows ?? 0);
            }
            const ruleIds = [...rules.keys()];
            if (!ruleIds.length)
                return;
            const costs = await manager.query(`SELECT product_id, average_cost FROM price_list_version_costs
         WHERE version_id = ? AND average_cost IS NOT NULL AND product_id IN (?)`, [versionId, ruleIds]);
            const uoms = await this.data.loadUoms(ruleIds, manager);
            const allowed = new Set(lists.map((list) => list.id));
            const own = costs.flatMap((row) => {
                const rule = rules.get(row.product_id) ?? null;
                const writes = this.rules.marginWrites(row.product_id, Number(row.average_cost), rule, lists, uoms.get(row.product_id) ?? []);
                return this.rules.withMirrors(writes, rule, allowed);
            });
            const linked = await this.rules.cascade(manager, tenantId, versionId, allowed, own, new Map());
            const writes = await this.onlyPriced(manager, versionId, [...own, ...linked.writes]);
            await this.upsertItems(manager, versionId, writes);
            updated += writes.length;
        });
        return { detail: await this.detail(tenantId, versionId), updated };
    }
    async publish(tenantId, versionId, userId, dto) {
        await this.findVersion(tenantId, versionId);
        const terms = {
            validFrom: dateOnly(dto.valid_from),
            time: dto.valid_from_time || null,
            validTo: dto.valid_to ? dateOnly(dto.valid_to) : null,
            userId,
        };
        assertRange(terms.validFrom, terms.validTo);
        const startsAt = (0, effective_date_util_1.effectiveInstant)(terms.validFrom, terms.time);
        await this.dataSource.transaction(async (manager) => {
            const [locked] = await this.lockVersion(manager, versionId);
            if (locked?.status !== 'draft')
                throw new common_1.BadRequestException('Esta versión ya no es un borrador.');
            if (startsAt.getTime() <= Date.now()) {
                await this.applyVersion(manager, tenantId, versionId, terms);
                return;
            }
            await manager.query(`UPDATE price_list_versions
         SET valid_from = ?, valid_from_time = ?, valid_to = ?, scheduled_at = ?, scheduled_by = ?, updated_at = NOW()
         WHERE id = ?`, [terms.validFrom, terms.time, terms.validTo, (0, effective_date_util_1.sqlUtc)(startsAt), userId, versionId]);
        });
        return this.detail(tenantId, versionId);
    }
    async unschedule(tenantId, versionId) {
        await this.findVersion(tenantId, versionId);
        await this.dataSource.transaction(async (manager) => {
            const [locked] = await this.lockVersion(manager, versionId);
            if (locked?.status !== 'draft')
                throw new common_1.BadRequestException('Ya se publicó: sus precios están en uso.');
            await manager.query(`UPDATE price_list_versions SET scheduled_at = NULL, scheduled_by = NULL, updated_at = NOW() WHERE id = ?`, [versionId]);
        });
        return this.detail(tenantId, versionId);
    }
    dueVersions() {
        return this.dataSource.query(`SELECT id, tenant_id FROM price_list_versions
       WHERE status = 'draft' AND scheduled_at <= UTC_TIMESTAMP() ORDER BY scheduled_at, number`);
    }
    async publishScheduled({ id, tenant_id }) {
        return this.dataSource.transaction(async (manager) => {
            const [locked] = await this.lockVersion(manager, id);
            if (locked?.status !== 'draft' || !Number(locked.is_due))
                return false;
            await this.applyVersion(manager, tenant_id, id, {
                validFrom: dateOnly(locked.valid_from),
                time: locked.valid_from_time,
                validTo: locked.valid_to ? dateOnly(locked.valid_to) : null,
                userId: locked.scheduled_by,
            });
            return true;
        });
    }
    lockVersion(manager, versionId) {
        return manager.query(`SELECT status, valid_from, valid_from_time, valid_to, scheduled_at, scheduled_by, scheduled_at <= UTC_TIMESTAMP() AS is_due
       FROM price_list_versions WHERE id = ? FOR UPDATE`, [versionId]);
    }
    async applyVersion(manager, tenantId, versionId, terms) {
        const iepsFlag = (await (0, fiscal_tax_policy_util_1.loadTenantIepsEnabled)(this.dataSource, tenantId)) ? 1 : 0;
        await manager.query(`UPDATE price_list_version_items i
       INNER JOIN product_prices pp
         ON pp.product_id = i.product_id
        AND pp.price_list_id = i.price_list_id
        AND pp.product_uom_id = i.product_uom_id
       SET i.price = pp.price, i.previous_price = pp.price
       WHERE i.version_id = ?
         AND i.previous_price IS NOT NULL
         AND ABS(i.price - i.previous_price) <= ${COST_EPSILON}`, [versionId]);
        await manager.query(`INSERT INTO product_prices (
         id, product_id, price_list_id, product_uom_id, price,
         iva_percentage, ieps_percentage, iva_unit_total, ieps_unit_total,
         subtotal, total, created_at, updated_at
       )
       SELECT UUID(), i.product_id, i.price_list_id, i.product_uom_id, i.price,
              COALESCE(tax.iva, 0), COALESCE(tax.ieps, 0),
              ROUND(i.price * COALESCE(tax.iva, 0) / 100, 2),
              ROUND(i.price * COALESCE(tax.ieps, 0) / 100, 2),
              ROUND(i.price, 2),
              ROUND(i.price * (1 + (COALESCE(tax.iva, 0) + COALESCE(tax.ieps, 0)) / 100), 2),
              NOW(), NOW()
       FROM price_list_version_items i
       LEFT JOIN (
         SELECT pp.product_id, pp.iva_percentage AS iva, IF(? = 0, 0, pp.ieps_percentage) AS ieps,
                ROW_NUMBER() OVER (
                  PARTITION BY pp.product_id
                  ORDER BY COUNT(*) DESC, pp.iva_percentage DESC, pp.ieps_percentage DESC
                ) AS position
         FROM product_prices pp
         INNER JOIN products p ON p.id = pp.product_id AND p.tenant_id = ?
         WHERE pp.iva_percentage > 0 OR pp.ieps_percentage > 0
         GROUP BY pp.product_id, pp.iva_percentage, pp.ieps_percentage
       ) tax ON tax.product_id = i.product_id AND tax.position = 1
       WHERE i.version_id = ?
         AND (i.previous_price IS NULL OR ABS(i.price - i.previous_price) > ${COST_EPSILON})
       ON DUPLICATE KEY UPDATE
         price = VALUES(price),
         ieps_percentage = IF(? = 0, 0, ieps_percentage),
         iva_unit_total = ROUND(VALUES(price) * iva_percentage / 100, 2),
         ieps_unit_total = ROUND(VALUES(price) * IF(? = 0, 0, ieps_percentage) / 100, 2),
         subtotal = ROUND(VALUES(price), 2),
         total = ROUND(
           VALUES(price)
           + (VALUES(price) * iva_percentage / 100)
           + (VALUES(price) * IF(? = 0, 0, ieps_percentage) / 100)
         , 2),
         updated_at = NOW()`, [iepsFlag, tenantId, versionId, iepsFlag, iepsFlag, iepsFlag]);
        await manager.query(`UPDATE price_list_versions
       SET status = 'published', valid_from = ?, valid_from_time = ?, valid_to = ?, scheduled_at = NULL,
           published_at = NOW(), published_by = ?, updated_at = NOW()
       WHERE id = ?`, [terms.validFrom, terms.time, terms.validTo, terms.userId, versionId]);
        await this.supersedeCovered(manager, tenantId, versionId);
    }
    async findVersion(tenantId, versionId) {
        const rows = await this.dataSource.query(`SELECT id, tenant_id, number, name, status, valid_from, valid_from_time, valid_to, scheduled_at, notes,
              price_list_ids, editable_list_ids, base_version_id
       FROM price_list_versions
       WHERE id = ? AND tenant_id = ?
       LIMIT 1`, [versionId, tenantId]);
        const record = rows[0];
        if (!record)
            throw new common_1.NotFoundException('Versión no encontrada');
        return record;
    }
    async lockLists(manager, tenantId) {
        await manager.query(`SELECT id FROM product_price_lists WHERE tenant_id = ? ORDER BY id FOR UPDATE`, [tenantId]);
    }
    async draftsByList(tenantId, db = this.dataSource, lock = false) {
        const rows = await db.query(`SELECT id, name, price_list_ids, scheduled_at FROM price_list_versions
       WHERE tenant_id = ? AND status = 'draft' ORDER BY number DESC${lock ? ' FOR UPDATE' : ''}`, [tenantId]);
        return new Map(rows.flatMap(({ id, name, price_list_ids, scheduled_at }) => {
            const draft = { id, name, scheduled_for: scheduledStamp(scheduled_at) };
            return jsonIds(price_list_ids).map((list) => [list, draft]);
        }));
    }
    async assertListsFree(manager, tenantId, lists, exceptVersionId = null) {
        const taken = await this.draftsByList(tenantId, manager, true);
        const busy = lists.flatMap((list) => {
            const draft = taken.get(list.id);
            return draft && draft.id !== exceptVersionId ? [`«${list.name}» ya está en el borrador «${draft.name}»`] : [];
        });
        if (busy.length) {
            throw new common_1.BadRequestException(`${busy.join('; ')}. Quítala de ahí, o publica ese borrador, para usarla aquí.`);
        }
    }
    async versionListIds(manager, versionId) {
        const rows = await manager.query(`SELECT price_list_ids FROM price_list_versions WHERE id = ? FOR UPDATE`, [versionId]);
        return jsonIds(rows[0]?.price_list_ids);
    }
    async saveVersionLists(manager, versionId, listIds) {
        const ids = JSON.stringify(listIds);
        await manager.query(`UPDATE price_list_versions SET price_list_ids = ?, editable_list_ids = ?, updated_at = NOW() WHERE id = ?`, [ids, ids, versionId]);
    }
    async publishedVersionByList(db, tenantId, listIds) {
        const rows = await db.query(`SELECT id, price_list_ids FROM price_list_versions
       WHERE tenant_id = ? AND status <> 'draft' ORDER BY published_at DESC, number DESC`, [tenantId]);
        const result = new Map();
        for (const row of rows) {
            for (const listId of jsonIds(row.price_list_ids)) {
                if (listIds.includes(listId) && !result.has(listId))
                    result.set(listId, row.id);
            }
        }
        return result;
    }
    async currentByList(tenantId) {
        const rows = await this.dataSource.query(`SELECT id, number, name, status, valid_from, valid_to, published_at, price_list_ids FROM price_list_versions
       WHERE tenant_id = ? AND status = 'published' ORDER BY published_at DESC, number DESC`, [tenantId]);
        const result = new Map();
        for (const { price_list_ids, ...row } of rows) {
            const version = {
                ...row,
                number: Number(row.number),
                valid_from: row.valid_from ? dateOnly(row.valid_from) : null,
                valid_to: row.valid_to ? dateOnly(row.valid_to) : null,
            };
            for (const listId of jsonIds(price_list_ids))
                if (!result.has(listId))
                    result.set(listId, version);
        }
        return result;
    }
    async publishedCosts(manager, tenantId, listIds) {
        const versions = await this.publishedVersionByList(manager, tenantId, listIds);
        if (!versions.size)
            return new Map();
        const rows = await manager.query(`SELECT version_id, product_id, average_cost FROM price_list_version_costs
       WHERE version_id IN (?) AND average_cost IS NOT NULL`, [[...new Set(versions.values())]]);
        const byVersion = new Map();
        for (const row of rows) {
            const costs = byVersion.get(row.version_id) ?? new Map();
            costs.set(row.product_id, Number(row.average_cost));
            byVersion.set(row.version_id, costs);
        }
        return new Map([...versions].map(([listId, id]) => [listId, byVersion.get(id) ?? new Map()]));
    }
    async supersedeCovered(manager, tenantId, newestId) {
        const active = new Set((await this.data.loadLists(tenantId, { activeOnly: true }, manager)).map((list) => list.id));
        const rows = await manager.query(`SELECT id, price_list_ids FROM price_list_versions
       WHERE tenant_id = ? AND status = 'published' ORDER BY (id = ?) DESC, published_at DESC, number DESC`, [tenantId, newestId]);
        const covered = new Set();
        const replaced = [];
        for (const row of rows) {
            const lists = jsonIds(row.price_list_ids);
            if (row.id !== newestId && lists.every((id) => covered.has(id) || !active.has(id)))
                replaced.push(row.id);
            for (const id of lists)
                covered.add(id);
        }
        if (!replaced.length)
            return;
        await manager.query(`UPDATE price_list_versions SET status = 'superseded', superseded_at = NOW(), updated_at = NOW() WHERE id IN (?)`, [replaced]);
    }
    editableIds(record) {
        if (record.status !== 'draft')
            return [];
        return jsonIds(record.editable_list_ids);
    }
    async lockDraft(manager, versionId) {
        const [locked] = await this.lockVersion(manager, versionId);
        if (locked?.status !== 'draft')
            throw new common_1.BadRequestException('Esta versión ya no es un borrador.');
        assertNotScheduled(locked);
    }
    assertDraft(record) {
        if (record.status !== 'draft') {
            throw new common_1.BadRequestException('Solo se puede modificar una versión en borrador.');
        }
        assertNotScheduled(record);
    }
    async summaryQuery(whereSql, params) {
        const rows = (await this.dataSource.query(`SELECT v.id, v.number, v.name, v.status, v.valid_from, v.valid_from_time, v.valid_to, v.notes,
              v.scheduled_at, v.scheduled_at < UTC_TIMESTAMP() - INTERVAL 3 MINUTE AS schedule_late,
              TRIM(CONCAT(IFNULL(su.first_name, ''), ' ', IFNULL(su.last_name, ''))) AS scheduled_by_name,
              v.price_list_ids, v.editable_list_ids, v.created_at, v.published_at, v.superseded_at,
              b.id AS base_id, b.name AS base_name, b.number AS base_number,
              TRIM(CONCAT(IFNULL(cu.first_name, ''), ' ', IFNULL(cu.last_name, ''))) AS created_by_name,
              TRIM(CONCAT(IFNULL(pu.first_name, ''), ' ', IFNULL(pu.last_name, ''))) AS published_by_name,
              (SELECT COUNT(*) FROM price_list_version_costs c
                WHERE c.version_id = v.id AND c.is_reference = 0) AS product_count,
              (SELECT COUNT(*) FROM price_list_version_items i
                WHERE i.version_id = v.id
                  AND (i.previous_price IS NULL OR ABS(i.price - i.previous_price) > ${COST_EPSILON})) AS changed_prices,
              (SELECT COUNT(DISTINCT i.product_id) FROM price_list_version_items i
                WHERE i.version_id = v.id
                  AND (i.previous_price IS NULL OR ABS(i.price - i.previous_price) > ${COST_EPSILON})) AS changed_products,
              (SELECT COUNT(*) FROM price_list_version_costs c
                WHERE c.version_id = v.id AND c.is_reference = 0 AND c.previous_average_cost IS NOT NULL
                  AND c.average_cost IS NOT NULL
                  AND ABS(c.average_cost - c.previous_average_cost) > ${COST_EPSILON}) AS cost_changed,
              (SELECT COUNT(*) FROM price_list_version_sends s
                WHERE s.version_id = v.id AND s.channel = 'email' AND s.status = 'sent') AS send_count,
              (SELECT COUNT(DISTINCT COALESCE(s.customer_id, s.to_email)) FROM price_list_version_sends s
                WHERE s.version_id = v.id AND s.channel = 'email' AND s.status = 'sent') AS customers_sent
       FROM price_list_versions v
       LEFT JOIN price_list_versions b ON b.id = v.base_version_id
       LEFT JOIN users cu ON cu.id = v.created_by
       LEFT JOIN users pu ON pu.id = v.published_by
       LEFT JOIN users su ON su.id = v.scheduled_by
       WHERE ${whereSql}
       ORDER BY v.number DESC`, params));
        const today = todayText();
        return rows.map((row) => {
            const status = row.status;
            const validTo = row.valid_to ? dateOnly(String(row.valid_to)) : null;
            let display = status === 'published' ? 'active' : status;
            if (status === 'published' && validTo && validTo < today)
                display = 'expired';
            const scheduledFor = status === 'draft' ? scheduledStamp(row.scheduled_at) : null;
            if (scheduledFor)
                display = 'scheduled';
            return {
                id: String(row.id),
                number: Number(row.number),
                name: String(row.name),
                status,
                display_status: display,
                valid_from: row.valid_from ? dateOnly(String(row.valid_from)) : null,
                valid_from_time: row.valid_from_time ?? null,
                valid_to: validTo,
                scheduled_for: scheduledFor,
                schedule_late: !!scheduledFor && Number(row.schedule_late) === 1,
                scheduled_by_name: (scheduledFor && row.scheduled_by_name) || null,
                notes: row.notes ?? null,
                price_list_ids: jsonIds(row.price_list_ids),
                editable_list_ids: status === 'draft' ? jsonIds(row.editable_list_ids) : [],
                product_count: Number(row.product_count ?? 0),
                changed_prices: Number(row.changed_prices ?? 0),
                changed_products: Number(row.changed_products ?? 0),
                cost_changed: Number(row.cost_changed ?? 0),
                send_count: Number(row.send_count ?? 0),
                customers_sent: Number(row.customers_sent ?? 0),
                base_version: row.base_id
                    ? { id: String(row.base_id), name: String(row.base_name), number: Number(row.base_number) }
                    : null,
                created_at: (0, price_update_data_service_1.asDateText)(row.created_at),
                created_by_name: row.created_by_name || null,
                published_at: row.published_at ? (0, price_update_data_service_1.asDateText)(row.published_at) : null,
                published_by_name: row.published_by_name || null,
                superseded_at: row.superseded_at ? (0, price_update_data_service_1.asDateText)(row.superseded_at) : null,
            };
        });
    }
    sheetWhere(versionId, query, isDraft) {
        const where = ['c.version_id = ?'];
        if (query.filter !== 'cost_pending')
            where.push('c.is_reference = 0');
        const params = [versionId];
        const search = query.search?.trim();
        if (search) {
            const term = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
            where.push(`(p.name LIKE ? ESCAPE '\\\\' OR p.sku LIKE ? ESCAPE '\\\\' OR IFNULL(p.external_sku, '') LIKE ? ESCAPE '\\\\')`);
            params.push(term, term, term);
        }
        switch (query.filter) {
            case 'cost_changed':
                where.push(`c.previous_average_cost IS NOT NULL AND c.average_cost IS NOT NULL
           AND ABS(c.average_cost - c.previous_average_cost) > ${COST_EPSILON}`);
                break;
            case 'cost_up':
                where.push(`${COST_TREND_SQL} > ${COST_EPSILON}`);
                break;
            case 'cost_down':
                where.push(`${COST_TREND_SQL} < -${COST_EPSILON}`);
                break;
            case 'price_changed':
                where.push(`EXISTS (SELECT 1 FROM price_list_version_items i
                   WHERE i.version_id = c.version_id AND i.product_id = c.product_id
                     AND (i.previous_price IS NULL OR ABS(i.price - i.previous_price) > ${COST_EPSILON}))`);
                break;
            case 'no_purchase':
                where.push('c.purchase_cost IS NULL AND c.cost_1 IS NULL AND c.cost_2 IS NULL');
                break;
            case 'cost_pending':
                where.push(isDraft ? COST_PENDING_SQL : '1 = 0');
                break;
            case 'no_price':
                where.push(`NOT EXISTS (SELECT 1 FROM price_list_version_items i
                       WHERE i.version_id = c.version_id AND i.product_id = c.product_id AND i.price > 0)`);
                break;
            default:
                break;
        }
        return { whereSql: where.join(' AND '), params };
    }
    async sheetStats(versionId, isDraft) {
        const rows = await this.dataSource.query(`SELECT
         SUM(c.is_reference = 0) AS products,
         SUM(c.is_reference = 0 AND c.previous_average_cost IS NOT NULL AND c.average_cost IS NOT NULL
             AND ABS(c.average_cost - c.previous_average_cost) > ${COST_EPSILON}) AS cost_changed,
         SUM(c.is_reference = 0 AND ${COST_TREND_SQL} > ${COST_EPSILON}) AS cost_up,
         SUM(c.is_reference = 0 AND ${COST_TREND_SQL} < -${COST_EPSILON}) AS cost_down,
         SUM(c.is_reference = 0 AND c.purchase_cost IS NULL AND c.cost_1 IS NULL AND c.cost_2 IS NULL) AS no_purchase,
         SUM(EXISTS (
               SELECT 1 FROM price_list_version_items i
               WHERE i.version_id = c.version_id AND i.product_id = c.product_id
                 AND (i.previous_price IS NULL OR ABS(i.price - i.previous_price) > ${COST_EPSILON})
             )) AS price_changed,
         SUM(c.is_reference = 0 AND NOT EXISTS (
               SELECT 1 FROM price_list_version_items i
               WHERE i.version_id = c.version_id AND i.product_id = c.product_id AND i.price > 0
             )) AS no_price,
         ${isDraft ? `SUM(${COST_PENDING_SQL})` : '0'} AS cost_pending
       FROM price_list_version_costs c
       WHERE c.version_id = ?`, [versionId]);
        const row = rows[0] ?? {};
        return {
            products: Number(row.products ?? 0),
            cost_changed: Number(row.cost_changed ?? 0),
            cost_up: Number(row.cost_up ?? 0),
            cost_down: Number(row.cost_down ?? 0),
            price_changed: Number(row.price_changed ?? 0),
            no_purchase: Number(row.no_purchase ?? 0),
            no_price: Number(row.no_price ?? 0),
            cost_pending: Number(row.cost_pending ?? 0),
        };
    }
    async loadRow(tenantId, versionId, productId) {
        const rows = (await this.dataSource.query(`SELECT p.id, p.sku, p.external_sku, p.name, p.is_active,
              c.product_id, c.cost_1, c.cost_2, c.average_cost, c.average_is_manual,
              c.previous_average_cost, c.note, c.purchase_cost, c.purchase_cost_at, c.purchase_1_folio, c.purchase_1_at,
              c.purchase_2_folio, c.purchase_2_at
       FROM price_list_version_costs c
       INNER JOIN products p ON p.id = c.product_id
       WHERE c.version_id = ? AND c.product_id = ?`, [versionId, productId]));
        const [row] = await this.hydrateRows(tenantId, versionId, rows, true);
        if (!row)
            throw new common_1.NotFoundException('El producto no está en esta versión.');
        return row;
    }
    async hydrateRows(tenantId, versionId, rows, isDraft) {
        if (!rows.length)
            return [];
        const ids = rows.map((row) => row.id);
        const uoms = await this.data.loadUoms(ids);
        const items = (await this.dataSource.query(`SELECT product_id, price_list_id, product_uom_id, price, previous_price
       FROM price_list_version_items
       WHERE version_id = ? AND product_id IN (?)`, [versionId, ids]));
        const current = (await this.dataSource.query(`SELECT product_id, price_list_id, product_uom_id, price
       FROM product_prices
       WHERE product_id IN (?)`, [ids]));
        const currentByProduct = new Map();
        for (const item of current) {
            const list = currentByProduct.get(item.product_id) ?? [];
            list.push({
                price_list_id: item.price_list_id,
                product_uom_id: item.product_uom_id,
                price: Number(item.price),
            });
            currentByProduct.set(item.product_id, list);
        }
        const byProduct = new Map();
        for (const item of items) {
            const list = byProduct.get(item.product_id) ?? [];
            list.push({
                price_list_id: item.price_list_id,
                product_uom_id: item.product_uom_id,
                price: Number(item.price),
                previous_price: item.previous_price == null ? null : Number(item.previous_price),
            });
            byProduct.set(item.product_id, list);
        }
        const rules = await this.rules.load(tenantId, { productIds: ids });
        const dependentRules = [...(await this.rules.load(tenantId, { sourceIds: ids })).values()];
        const dependentNames = dependentRules.length
            ? await this.dataSource.query(`SELECT id, name, COALESCE(NULLIF(TRIM(external_sku), ''), sku) AS code FROM products WHERE id IN (?)`, [dependentRules.map((rule) => rule.product_id)])
            : [];
        const nameById = new Map(dependentNames.map((item) => [item.id, item]));
        const sourceCosts = await this.sourceCosts(tenantId, versionId, [...rules.values()]);
        const pendingCosts = isDraft ? await this.pendingCosts(tenantId, versionId, ids) : new Map();
        const entries = await this.purchaseEntries(tenantId, versionId, ids);
        return rows.map((row) => {
            const rule = rules.get(row.id);
            const selected = (uoms.get(row.id) ?? []).slice(0, price_update_data_service_1.UOMS_PER_PRODUCT);
            const selectedIds = new Set(selected.map((uom) => uom.id));
            const average = toNumber(row.average_cost);
            const previous = toNumber(row.previous_average_cost);
            return {
                id: row.id,
                sku: row.sku,
                code: row.external_sku?.trim() || row.sku,
                name: row.name,
                is_active: isTrue(row.is_active),
                uoms: selected,
                cost_1: toNumber(row.cost_1),
                cost_2: toNumber(row.cost_2),
                average_cost: average,
                average_is_manual: isTrue(row.average_is_manual),
                previous_average_cost: previous,
                note: row.note,
                purchase_cost: row.purchase_cost == null ? null : { cost: Number(row.purchase_cost), updated_at: row.purchase_cost_at },
                purchase_entry: entries.get(row.id) ?? null,
                pending_cost: pendingCosts.get(row.id) ?? null,
                source_cost: rule?.source ? (sourceCosts.get(rule.source.product_id) ?? null) : null,
                rule: rule
                    ? {
                        cost_unit: rule.cost_unit,
                        cost_divisor: rule.cost_divisor,
                        rounding: rule.rounding,
                        margins: rule.margins,
                        mirrors: rule.mirrors,
                        source: rule.source,
                    }
                    : null,
                dependents: dependentRules
                    .filter((item) => item.source?.product_id === row.id)
                    .map((item) => nameById.get(item.product_id))
                    .filter((item) => !!item),
                current_prices: currentByProduct.get(row.id) ?? [],
                cost_change_pct: average != null && previous != null && previous > 0
                    ? Number((((average - previous) / previous) * 100).toFixed(2))
                    : null,
                purchase_1: row.purchase_1_folio
                    ? { folio: row.purchase_1_folio, purchased_at: (0, price_update_data_service_1.asDateText)(row.purchase_1_at) }
                    : null,
                purchase_2: row.purchase_2_folio
                    ? { folio: row.purchase_2_folio, purchased_at: (0, price_update_data_service_1.asDateText)(row.purchase_2_at) }
                    : null,
                prices: (byProduct.get(row.id) ?? []).filter((price) => selectedIds.has(price.product_uom_id)),
            };
        });
    }
    async productHistory(tenantId, versionId, productId) {
        await this.findVersion(tenantId, versionId);
        const rules = await this.rules.load(tenantId);
        const owner = (0, price_rule_util_1.costOwnerOf)(productId, (key) => rules.get(key)?.source);
        const [costs, rows] = await Promise.all([
            this.purchaseCosts.history(tenantId, owner),
            this.dataSource.query(`SELECT v.id, v.name, v.published_at, i.price_list_id, i.product_uom_id, i.price
         FROM (
           SELECT id, name, number, published_at FROM price_list_versions
           WHERE tenant_id = ? AND status <> 'draft' AND id <> ?
             AND EXISTS (
               SELECT 1 FROM price_list_version_items x
               WHERE x.version_id = price_list_versions.id AND x.product_id = ?
             )
           ORDER BY number DESC LIMIT ${PRICE_HISTORY_SIZE}
         ) v
         INNER JOIN price_list_version_items i ON i.version_id = v.id AND i.product_id = ?
         ORDER BY v.number DESC`, [tenantId, versionId, productId, productId]),
        ]);
        const published = new Map();
        for (const row of rows) {
            const entry = published.get(row.id) ?? { id: row.id, name: row.name, published_at: row.published_at, prices: [] };
            entry.prices.push({
                price_list_id: row.price_list_id,
                product_uom_id: row.product_uom_id,
                price: Number(row.price),
            });
            published.set(row.id, entry);
        }
        return { cost_product_id: owner, costs, prices: [...published.values()] };
    }
    async purchaseEntries(tenantId, versionId, productIds) {
        const rules = await this.rules.load(tenantId);
        const owners = new Map(productIds.map((id) => [id, (0, price_rule_util_1.costOwnerOf)(id, (key) => rules.get(key)?.source)]));
        const ownerIds = [...new Set(owners.values())];
        const rows = await this.dataSource.query(`SELECT l.product_id, l.version, l.versions, l.cost, l.note, l.created_at,
              NULLIF(TRIM(CONCAT(IFNULL(u.first_name, ''), ' ', IFNULL(u.last_name, ''))), '') AS created_by_name
       FROM (
         SELECT product_id, cost, note, created_by, created_at,
                ROW_NUMBER() OVER (PARTITION BY product_id ORDER BY created_at, id) AS version,
                COUNT(*) OVER (PARTITION BY product_id) AS versions
         FROM price_update_purchase_cost_logs
         WHERE tenant_id = ? AND product_id IN (?)
       ) l
       INNER JOIN price_list_version_costs c ON c.version_id = ? AND c.product_id = l.product_id
       INNER JOIN price_list_versions v ON v.id = c.version_id
       LEFT JOIN users u ON u.id = l.created_by
       WHERE ABS(l.cost - c.purchase_cost) <= ${COST_EPSILON}
         AND (v.published_at IS NULL OR l.created_at <= v.published_at)
       ORDER BY l.version`, [tenantId, ownerIds, versionId]);
        const byOwner = new Map(rows.map((row) => [row.product_id, row]));
        const entries = new Map();
        for (const [id, owner] of owners) {
            const row = byOwner.get(owner);
            if (!row)
                continue;
            entries.set(id, {
                product_id: owner,
                version: Number(row.version),
                versions: Number(row.versions),
                cost: Number(row.cost),
                note: row.note,
                updated_at: row.created_at,
                updated_by_name: row.created_by_name,
            });
        }
        return entries;
    }
    async pendingCosts(tenantId, versionId, productIds) {
        const [live, rules] = await Promise.all([this.data.loadPurchaseCosts(tenantId), this.rules.load(tenantId)]);
        const owners = new Map(productIds.map((id) => [id, (0, price_rule_util_1.costOwnerOf)(id, (key) => rules.get(key)?.source)]));
        const copied = await this.dataSource.query(`SELECT product_id, purchase_cost FROM price_list_version_costs WHERE version_id = ? AND product_id IN (?)`, [versionId, [...new Set(owners.values())]]);
        const copiedById = new Map(copied.map((row) => [row.product_id, toNumber(row.purchase_cost)]));
        const pending = new Map();
        for (const [id, owner] of owners) {
            const current = live.get(owner);
            if (!current || !copiedById.has(owner) || !differs(current.cost, copiedById.get(owner) ?? null))
                continue;
            pending.set(id, { product_id: owner, cost: current.cost, updated_at: current.at });
        }
        return pending;
    }
    async sourceCosts(tenantId, versionId, rules) {
        const ids = [...new Set(rules.flatMap((rule) => (rule.source ? [rule.source.product_id] : [])))];
        if (!ids.length)
            return new Map();
        const [costs, sourceRules, uoms] = await Promise.all([
            this.dataSource.query(`SELECT product_id, average_cost, purchase_cost FROM price_list_version_costs
         WHERE version_id = ? AND product_id IN (?)`, [versionId, ids]),
            this.rules.load(tenantId, { productIds: ids }),
            this.data.loadUoms(ids),
        ]);
        return new Map(costs.map((row) => [
            row.product_id,
            {
                cost: toNumber(row.average_cost),
                purchase_cost: toNumber(row.purchase_cost),
                unit: sourceRules.get(row.product_id)?.cost_unit || (uoms.get(row.product_id)?.[0]?.name ?? ''),
            },
        ]));
    }
    async seedProducts(manager, tenantId, versionId, listIds) {
        if (!listIds.length)
            return [];
        const rows = await manager.query(`SELECT DISTINCT pp.product_id
       FROM product_prices pp
       INNER JOIN products p ON p.id = pp.product_id
       WHERE p.tenant_id = ? AND p.is_active = 1 AND pp.price_list_id IN (?) AND pp.price > 0`, [tenantId, listIds]);
        return this.includeProducts(manager, tenantId, versionId, rows.map((row) => row.product_id));
    }
    async includeProducts(manager, tenantId, versionId, productIds) {
        if (!productIds.length)
            return [];
        await manager.query(`UPDATE price_list_version_costs SET is_reference = 0 WHERE version_id = ? AND product_id IN (?)`, [versionId, productIds]);
        const added = await this.insertCostRows(manager, tenantId, versionId, productIds, false);
        return [...added, ...(await this.syncReferences(manager, tenantId, versionId))];
    }
    async syncReferences(manager, tenantId, versionId) {
        const rows = await manager.query(`SELECT product_id, is_reference FROM price_list_version_costs WHERE version_id = ?`, [versionId]);
        const rules = await this.rules.load(tenantId, {}, manager);
        const visible = new Set(rows.filter((row) => !isTrue(row.is_reference)).map((row) => row.product_id));
        const needed = new Set();
        for (const id of visible) {
            let source = rules.get(id)?.source;
            while (source && !needed.has(source.product_id)) {
                needed.add(source.product_id);
                source = rules.get(source.product_id)?.source;
            }
        }
        const extra = rows.filter((row) => isTrue(row.is_reference) && !needed.has(row.product_id)).map((row) => row.product_id);
        if (extra.length) {
            await manager.query(`DELETE FROM price_list_version_costs WHERE version_id = ? AND product_id IN (?)`, [
                versionId,
                extra,
            ]);
        }
        return this.insertCostRows(manager, tenantId, versionId, [...needed], true);
    }
    async insertCostRows(manager, tenantId, versionId, productIds, reference) {
        if (!productIds.length)
            return [];
        const present = await manager.query(`SELECT product_id FROM price_list_version_costs WHERE version_id = ?`, [versionId]);
        const known = new Set(present.map((row) => row.product_id));
        const missing = productIds.filter((id) => !known.has(id));
        if (!missing.length)
            return [];
        const bases = await this.publishedCosts(manager, tenantId, await this.versionListIds(manager, versionId));
        const previous = (id) => {
            for (const costs of bases.values())
                if (costs.has(id))
                    return costs.get(id);
            return null;
        };
        for (let index = 0; index < missing.length; index += CHUNK) {
            const chunk = missing.slice(index, index + CHUNK);
            await manager.query(`INSERT INTO price_list_version_costs (id, version_id, product_id, previous_average_cost, is_reference, updated_at)
         VALUES ${chunk.map(() => '(?, ?, ?, ?, ?, NOW())').join(', ')}`, chunk.flatMap((id) => [(0, crypto_1.randomUUID)(), versionId, id, previous(id), reference ? 1 : 0]));
        }
        return missing;
    }
    async seedItems(manager, versionId, listIds) {
        if (!listIds.length)
            return 0;
        const result = await manager.query(`INSERT INTO price_list_version_items (
         id, version_id, product_id, price_list_id, product_uom_id, price, previous_price, updated_at
       )
       SELECT UUID(), ?, pp.product_id, pp.price_list_id, pp.product_uom_id, pp.price, pp.price, NOW()
       FROM product_prices pp
       INNER JOIN price_list_version_costs c
         ON c.version_id = ? AND c.product_id = pp.product_id AND c.is_reference = 0
       WHERE pp.price_list_id IN (?)
         AND NOT EXISTS (
           SELECT 1 FROM price_list_version_items x
           WHERE x.version_id = ? AND x.product_id = pp.product_id
             AND x.price_list_id = pp.price_list_id AND x.product_uom_id = pp.product_uom_id
         )`, [versionId, versionId, listIds, versionId]);
        return Number(result?.affectedRows ?? 0);
    }
    async snapshotCosts(manager, tenantId, versionId, productIds) {
        const purchases = await this.data.loadPurchases(tenantId, productIds, manager);
        const live = await this.data.loadPurchaseCosts(tenantId, manager);
        const current = await manager.query(`SELECT product_id, average_is_manual, average_cost, previous_average_cost
         FROM price_list_version_costs WHERE version_id = ?${productIds ? ' AND product_id IN (?)' : ''}`, productIds ? [versionId, productIds] : [versionId]);
        const rules = await this.rules.load(tenantId, {}, manager);
        const listIds = await this.versionListIds(manager, versionId);
        const bases = await this.publishedCosts(manager, tenantId, listIds);
        const recalculated = new Map();
        const updates = [];
        for (const row of current) {
            const list = purchases.get(row.product_id) ?? [];
            const first = list[0] ?? null;
            const second = list[1] ?? null;
            const manual = isTrue(row.average_is_manual);
            const purchase = (0, price_rule_util_1.purchaseCostOf)(row.product_id, live, (id) => rules.get(id)?.source);
            const before = toNumber(row.average_cost);
            const average = manual
                ? before
                : purchase?.cost ?? (0, price_update_util_1.automaticBaseCost)(toNumber(row.previous_average_cost), perPresentation(first?.base_cost ?? null, rules.get(row.product_id)?.cost_divisor ?? 1), perPresentation(second?.base_cost ?? null, rules.get(row.product_id)?.cost_divisor ?? 1));
            if (purchase && !manual && !rules.get(row.product_id)?.source && differs(average, before)) {
                const lists = before != null ? ALL_LISTS : outdatedLists(row.product_id, purchase.cost, listIds, bases);
                if (lists.length)
                    recalculated.set(row.product_id, { cost: purchase.cost, lists });
            }
            updates.push({ productId: row.product_id, first, second, average, purchase });
        }
        for (let index = 0; index < updates.length; index += CHUNK) {
            const chunk = updates.slice(index, index + CHUNK);
            const placeholders = [];
            const params = [];
            for (const { productId, first, second, average, purchase } of chunk) {
                placeholders.push('(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())');
                params.push((0, crypto_1.randomUUID)(), versionId, productId, first?.base_cost ?? null, second?.base_cost ?? null, average, first?.folio ?? null, first ? sqlDateTime(first.purchased_at) : null, second?.folio ?? null, second ? sqlDateTime(second.purchased_at) : null, purchase?.cost ?? null, purchase?.at ?? null);
            }
            await manager.query(`INSERT INTO price_list_version_costs (
           id, version_id, product_id, cost_1, cost_2, average_cost,
           purchase_1_folio, purchase_1_at, purchase_2_folio, purchase_2_at,
           purchase_cost, purchase_cost_at, updated_at
         ) VALUES ${placeholders.join(', ')}
         ON DUPLICATE KEY UPDATE
           cost_1 = VALUES(cost_1),
           cost_2 = VALUES(cost_2),
           average_cost = VALUES(average_cost),
           purchase_1_folio = VALUES(purchase_1_folio),
           purchase_1_at = VALUES(purchase_1_at),
           purchase_2_folio = VALUES(purchase_2_folio),
           purchase_2_at = VALUES(purchase_2_at),
           purchase_cost = VALUES(purchase_cost),
           purchase_cost_at = VALUES(purchase_cost_at),
           updated_at = NOW()`, params);
        }
        await this.recalculate(manager, tenantId, versionId, recalculated, rules);
    }
    async priceAddedList(manager, tenantId, versionId, listId, skip) {
        const rows = await manager.query(`SELECT DISTINCT c.product_id, c.average_cost
       FROM price_list_version_costs c
       INNER JOIN price_list_version_items i
         ON i.version_id = c.version_id AND i.product_id = c.product_id AND i.price_list_id = ?
       WHERE c.version_id = ? AND c.purchase_cost IS NOT NULL AND c.average_cost IS NOT NULL`, [listId, versionId]);
        const rules = await this.rules.load(tenantId, {}, manager);
        const bases = await this.publishedCosts(manager, tenantId, [listId]);
        const costs = new Map();
        for (const row of rows) {
            const cost = Number(row.average_cost);
            if (skip.has(row.product_id) || rules.get(row.product_id)?.source)
                continue;
            const lists = outdatedLists(row.product_id, cost, [listId], bases);
            if (lists.length)
                costs.set(row.product_id, { cost, lists });
        }
        await this.recalculate(manager, tenantId, versionId, costs, rules);
    }
    async recalculate(manager, tenantId, versionId, costs, rules) {
        if (!costs.size)
            return;
        const editable = new Set(await this.versionListIds(manager, versionId));
        const lists = await this.data.loadLists(tenantId, { ids: [...editable] }, manager);
        const uoms = await this.data.loadUoms([...costs.keys()], manager);
        const own = [...costs].flatMap(([productId, { cost, lists: target }]) => {
            const rule = rules.get(productId) ?? null;
            return this.rules
                .withMirrors(this.rules.marginWrites(productId, cost, rule, lists, uoms.get(productId) ?? []), rule, editable)
                .filter((write) => target === ALL_LISTS || target.includes(write.price_list_id));
        });
        const linked = await this.rules.cascade(manager, tenantId, versionId, editable, own, new Map());
        await this.upsertItems(manager, versionId, await this.onlyPriced(manager, versionId, [...own, ...linked.writes]));
    }
    async onlyPriced(manager, versionId, writes, asked = new Set()) {
        if (!writes.length)
            return writes;
        const rows = await manager.query(`SELECT DISTINCT product_id, price_list_id FROM price_list_version_items
       WHERE version_id = ? AND price > 0 AND product_id IN (?)`, [versionId, [...new Set(writes.map((write) => write.product_id))]]);
        const priced = new Set(rows.map((row) => pairKey(row.product_id, row.price_list_id)));
        return writes.filter((write) => {
            const key = pairKey(write.product_id, write.price_list_id);
            return priced.has(key) || asked.has(key);
        });
    }
    async sourceWrites(manager, versionId, rule, editable, uoms) {
        const source = rule.source;
        if (!source)
            return [];
        const sourceUom = (0, price_rule_service_1.largestUom)((await this.data.loadUoms([source.product_id], manager)).get(source.product_id) ?? []);
        const items = await manager.query(`SELECT price_list_id, price FROM price_list_version_items
       WHERE version_id = ? AND product_id = ? AND product_uom_id = ? AND price > 0`, [versionId, source.product_id, sourceUom?.id ?? '']);
        const baseFactor = uoms[0]?.factor ?? 1;
        return items
            .filter((item) => editable.has(item.price_list_id))
            .flatMap((item) => uoms.map((uom) => ({
            product_id: rule.product_id,
            price_list_id: item.price_list_id,
            product_uom_id: uom.id,
            price: (0, unit_amount_util_1.roundUnitAmount)((0, price_rule_util_1.fromSource)(Number(item.price), source.operation, source.value) * (uom.factor / baseFactor)),
        })));
    }
    async saveLinkedCosts(manager, versionId, costs, purchasedAt) {
        for (const [productId, cost] of costs) {
            if (purchasedAt) {
                await manager.query(`UPDATE price_list_version_costs SET purchase_cost = ?, purchase_cost_at = ?
           WHERE version_id = ? AND product_id = ?`, [cost, purchasedAt, versionId, productId]);
            }
            await manager.query(`UPDATE price_list_version_costs
         SET average_cost = ?,
             average_is_manual = IF(purchase_cost IS NOT NULL AND ABS(purchase_cost - ?) <= ${COST_EPSILON}, 0, 1)
         WHERE version_id = ? AND product_id = ?`, [cost, cost, versionId, productId]);
        }
    }
    async upsertItems(manager, versionId, writes) {
        for (let index = 0; index < writes.length; index += CHUNK) {
            const chunk = writes.slice(index, index + CHUNK);
            const params = [];
            for (const row of chunk) {
                params.push((0, crypto_1.randomUUID)(), versionId, row.product_id, row.price_list_id, row.product_uom_id, row.price);
            }
            await manager.query(`INSERT INTO price_list_version_items (
           id, version_id, product_id, price_list_id, product_uom_id, price, previous_price, updated_at
         ) VALUES ${chunk.map(() => '(?, ?, ?, ?, ?, ?, NULL, NOW())').join(', ')}
         ON DUPLICATE KEY UPDATE price = VALUES(price), updated_at = NOW()`, params);
        }
    }
};
exports.PriceListVersionsService = PriceListVersionsService;
exports.PriceListVersionsService = PriceListVersionsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        price_update_data_service_1.PriceUpdateDataService,
        price_list_service_1.PriceListService,
        price_rule_service_1.PriceRuleService,
        purchase_cost_service_1.PurchaseCostService])
], PriceListVersionsService);
const pairKey = (productId, listId) => `${productId}:${listId}`;
function outdatedLists(productId, cost, listIds, published) {
    return listIds.filter((listId) => differs(cost, published.get(listId)?.get(productId) ?? null));
}
function jsonIds(value) {
    if (Array.isArray(value))
        return value.map(String);
    if (typeof value === 'string' && value.trim()) {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed.map(String) : [];
        }
        catch {
            return [];
        }
    }
    return [];
}
function toNumber(value) {
    if (value == null || value === '')
        return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}
function differs(a, b) {
    return a == null || b == null ? a !== b : Math.abs(a - b) > COST_EPSILON;
}
function perPresentation(cost, divisor) {
    return cost == null ? null : (0, unit_amount_util_1.roundUnitAmount)(cost * divisor);
}
function nullableAmount(value) {
    return value == null ? null : (0, unit_amount_util_1.roundUnitAmount)(value);
}
function isTrue(value) {
    return value === true || value === 1 || value === '1';
}
function nullableDate(value) {
    return value ? String(value) : null;
}
function dateOnly(value) {
    return String(value).slice(0, 10);
}
function todayText() {
    return (0, effective_date_util_1.localStamp)(new Date()).slice(0, 10);
}
function scheduledStamp(value) {
    return value ? (0, effective_date_util_1.localStamp)(new Date(`${String(value).slice(0, 19).replace(' ', 'T')}Z`)) : null;
}
function assertNotScheduled(record) {
    const stamp = scheduledStamp(record.scheduled_at);
    if (!stamp)
        return;
    const [date, time] = stamp.split('T');
    throw new common_1.BadRequestException(`Está programada para ${(0, effective_date_util_1.effectiveText)(date, time)}. Quita la programación para cambiarla.`);
}
function addDays(date, days) {
    const [y, m, d] = date.split('-').map(Number);
    const next = new Date(y, m - 1, d + days);
    const pad = (n) => String(n).padStart(2, '0');
    return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`;
}
function assertRange(from, to) {
    if (to && to < from) {
        throw new common_1.BadRequestException('La vigencia termina antes de empezar.');
    }
}
function defaultVersionName(date) {
    const [y, m, d] = date.split('-').map(Number);
    const target = new Date(Date.UTC(y, m - 1, d));
    const day = target.getUTCDay() || 7;
    target.setUTCDate(target.getUTCDate() + 4 - day);
    const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
    const week = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
    return `Semana ${week} · ${target.getUTCFullYear()}`;
}
function sqlDateTime(value) {
    if (!value)
        return null;
    const date = new Date(value.includes('T') ? value : value.replace(' ', 'T'));
    if (Number.isNaN(date.getTime()))
        return value.slice(0, 19);
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
//# sourceMappingURL=price-list-versions.service.js.map