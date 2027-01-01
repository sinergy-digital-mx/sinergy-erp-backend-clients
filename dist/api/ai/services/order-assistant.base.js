"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderAssistantBase = exports.MAX_LINES = exports.MAX_OPTIONS = void 0;
exports.aliasKey = aliasKey;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const XLSX = __importStar(require("xlsx"));
const product_search_correction_util_1 = require("../../products/utils/product-search-correction.util");
const measure_match_util_1 = require("../utils/measure-match.util");
const order_match_util_1 = require("../utils/order-match.util");
const sales_order_assistant_prompts_1 = require("../utils/sales-order-assistant.prompts");
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_SHEET_BYTES = 5 * 1024 * 1024;
const MAX_SHEET_CHARS = 60000;
const MAX_IMAGES = 6;
const SHEET_EXTENSIONS = /\.(xlsx|xlsm|xls|csv|ods)$/i;
exports.MAX_OPTIONS = 5;
exports.MAX_LINES = 120;
const MAX_PREFERRED_FALLBACK = 30;
const WEAK_SCORE = 0;
function aliasKey(line) {
    return (0, order_match_util_1.refKey)([line.code, line.ref].filter(Boolean).join(' '));
}
class OrderAssistantBase {
    ai;
    dataSource;
    constructor(ai, dataSource) {
        this.ai = ai;
        this.dataSource = dataSource;
    }
    async saveAliases(tenantId, scope, items) {
        const clean = items
            .map((item) => ({ key: aliasKey(item), ref: String(item.ref ?? '').trim().slice(0, 255), product_id: String(item.product_id ?? '') }))
            .filter((item) => item.key && item.product_id);
        if (!clean.length)
            return { saved: 0 };
        const ids = Array.from(new Set(clean.map((item) => item.product_id)));
        const valid = await this.dataSource.query(`SELECT id FROM products WHERE tenant_id = ? AND id IN (?)`, [tenantId, ids]);
        const validIds = new Set(valid.map((row) => row.id));
        let saved = 0;
        for (const item of clean) {
            if (!validIds.has(item.product_id))
                continue;
            await this.dataSource.query(`INSERT INTO ai_order_aliases (id, tenant_id, customer_id, ref_key, ref_text, product_id, uses)
         VALUES (?, ?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE product_id = VALUES(product_id), ref_text = VALUES(ref_text), uses = uses + 1`, [(0, crypto_1.randomUUID)(), tenantId, scope, item.key, item.ref, item.product_id]);
            saved += 1;
        }
        return { saved };
    }
    async searchProducts(tenantId, search, branchId = null) {
        const term = String(search ?? '').trim();
        if (term.length < 2)
            return [];
        const rows = await this.findProductRows(tenantId, term, 60);
        const products = rows
            .map((row) => ({ row, score: (0, order_match_util_1.matchScore)(term, row) }))
            .sort((a, b) => b.score - a.score || a.row.name.localeCompare(b.row.name, 'es'))
            .slice(0, 20)
            .map(({ row, score }) => ({ id: row.id, name: row.name, sku: row.sku, score }));
        await this.attachStock(tenantId, branchId, products);
        return products;
    }
    async attachStock(tenantId, branchId, products) {
        const ids = Array.from(new Set(products.map((p) => p.id)));
        if (!ids.length)
            return;
        const rows = await this.dataSource.query(`SELECT b.product_id, COALESCE(SUM(b.available_quantity), 0) AS qty, MAX(u.name) AS uom
       FROM inv_s_batches b
       JOIN warehouses w ON w.id = b.warehouse_id
       LEFT JOIN uom_catalog u ON u.id = b.uom_id
       WHERE b.tenant_id = ? AND b.product_id IN (?) ${branchId ? 'AND w.billing_branch_id = ?' : ''}
       GROUP BY b.product_id`, branchId ? [tenantId, ids, branchId] : [tenantId, ids]);
        const byId = new Map(rows.map((row) => [row.product_id, row]));
        for (const product of products) {
            const row = byId.get(product.id);
            product.stock = row ? Math.max(0, Number(row.qty) || 0) : 0;
            product.stock_uom = row?.uom ?? null;
        }
    }
    async resolveLines(tenantId, rawLines, previous, options) {
        const chosen = new Map();
        for (const line of previous ?? []) {
            if (line?.product_id && line.ref)
                chosen.set(aliasKey(line), String(line.product_id));
        }
        const keys = rawLines.map(aliasKey);
        const aliases = await this.loadAliases(tenantId, options.aliasScopes, keys);
        const fixedIds = Array.from(new Set([...keys.map((key) => chosen.get(key) ?? aliases.get(key)).filter(Boolean)]));
        const fixedProducts = await this.loadProducts(tenantId, fixedIds);
        const lines = [];
        const pending = [];
        let vocabulary = null;
        for (const [index, raw] of rawLines.entries()) {
            const base = {
                ref: String(raw.ref).trim().slice(0, 255),
                quantity: typeof raw.quantity === 'number' && Number.isFinite(raw.quantity) ? raw.quantity : null,
                unit: raw.unit ? String(raw.unit).trim().slice(0, 40) : null,
                note: raw.note ? String(raw.note).trim().slice(0, 300) : null,
            };
            const key = keys[index];
            const userPick = chosen.get(key);
            const learned = aliases.get(key);
            const fixedId = userPick ?? learned;
            const fixed = fixedId ? fixedProducts.get(fixedId) : undefined;
            if (fixed) {
                lines.push({ ...base, status: 'found', source: userPick ? 'user' : 'learned', product: fixed, options: [] });
                continue;
            }
            vocabulary ??= await (0, product_search_correction_util_1.loadProductVocabulary)((sql, params) => this.dataSource.query(sql, params), tenantId);
            const text = (0, product_search_correction_util_1.correctProductSearch)(base.ref, vocabulary) ?? base.ref;
            const candidates = await this.findCandidates(tenantId, text, raw, options);
            const decision = (0, order_match_util_1.obviousMatch)(candidates.map((item) => item.score));
            if (decision === 'found') {
                lines.push({ ...base, status: 'found', source: 'catalog', product: candidates[0], options: candidates.slice(1) });
            }
            else if (!candidates.length) {
                lines.push({ ...base, status: 'not_found', source: null, product: null, options: [] });
            }
            else {
                lines.push({ ...base, status: 'ambiguous', source: null, product: null, options: candidates });
                pending.push({ index: lines.length - 1, candidates });
            }
        }
        if (pending.length) {
            const suggested = await this.breakTies(tenantId, lines, pending, options.resolveSystem);
            for (const { index, candidates } of pending) {
                const line = lines[index];
                const unrelated = candidates.every((item) => item.score === WEAK_SCORE) && !suggested.has(index);
                if (line.status === 'ambiguous' && unrelated)
                    line.status = 'not_found';
                line.options = unrelated ? [] : line.options.slice(0, exports.MAX_OPTIONS);
            }
        }
        return lines;
    }
    async findCandidates(tenantId, text, raw, options) {
        const code = String(raw.code ?? '').trim();
        const strict = options.strictMeasures === true;
        const names = Array.from(new Set([text, strict ? String(raw.ref).trim() : '', String(raw.search ?? '').trim()])).filter(Boolean);
        const score = strict ? measure_match_util_1.measuredScore : order_match_util_1.matchScore;
        const terms = code ? [...names, code] : names;
        const rows = new Map();
        for (const term of terms) {
            for (const row of await this.findProductRows(tenantId, term, strict ? 300 : 80))
                rows.set(row.id, row);
        }
        for (const row of options.preferred ?? [])
            rows.set(row.id, row);
        const preferred = new Set((options.preferred ?? []).map((row) => row.id));
        const scored = Array.from(rows.values()).map((row) => {
            const byName = Math.max(...names.map((term) => score(term, row)));
            const byCode = code && (0, order_match_util_1.matchScore)(code, row) === 1 ? (byName >= 0.2 ? 1 : 0.7) : 0;
            const boost = preferred.has(row.id) && byName >= 0.34 && byName < 0.98 ? 0.1 : 0;
            const boosted = Math.min(boost ? 0.98 : 1, byName + boost);
            const unconfirmed = strict && byName < 1 && names.every((term) => (0, measure_match_util_1.compareMeasures)(term, row.name).status === 'different');
            return { id: row.id, name: row.name, sku: row.sku, score: Math.max(unconfirmed ? Math.min(boosted, measure_match_util_1.UNCONFIRMED_MEASURE_MAX) : boosted, byCode) };
        });
        const sorted = scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'es'));
        const good = sorted.filter((item) => item.score >= 0.34).slice(0, options.maxOptions ?? exports.MAX_OPTIONS);
        if (good.length || !options.preferred?.length)
            return good;
        return options.preferred.slice(0, MAX_PREFERRED_FALLBACK).map((row) => ({ id: row.id, name: row.name, sku: row.sku, score: WEAK_SCORE }));
    }
    async breakTies(tenantId, lines, pending, system) {
        const listing = pending
            .map((item, position) => {
            const options = item.candidates.map((candidate, i) => `   ${i + 1}. ${candidate.name}${candidate.sku ? ` [${candidate.sku}]` : ''}`).join('\n');
            const line = lines[item.index];
            return `#${position} Pedido: "${line.ref}"${line.unit ? ` (${line.unit})` : ''}\n${options}`;
        })
            .join('\n\n');
        const suggested = new Set();
        let result = null;
        try {
            result = await this.ai.structured(tenantId, {
                system,
                content: [{ type: 'text', text: listing }],
                schema: sales_order_assistant_prompts_1.ASSISTANT_RESOLVE_SCHEMA,
                maxTokens: 4000,
            });
        }
        catch {
            return suggested;
        }
        for (const decision of result?.decisions ?? []) {
            const item = pending[decision.index];
            if (!item)
                continue;
            const line = lines[item.index];
            const choice = decision.choice != null ? item.candidates[decision.choice - 1] : undefined;
            if (choice)
                suggested.add(item.index);
            if (choice && !decision.ambiguous) {
                line.status = 'found';
                line.source = 'ai';
                line.product = choice;
                line.options = item.candidates.filter((candidate) => candidate.id !== choice.id);
            }
            else if (choice) {
                line.options = [choice, ...item.candidates.filter((candidate) => candidate.id !== choice.id)];
            }
            else if (!decision.ambiguous) {
                line.status = 'not_found';
            }
        }
        return suggested;
    }
    async findProductRows(tenantId, ref, limit) {
        const raw = String(ref ?? '').trim();
        const tokens = (0, order_match_util_1.searchTokens)(raw)
            .map((token) => (token.length > 4 && token.endsWith('s') ? token.slice(0, -1) : token))
            .slice(0, 5);
        const conditions = ['sku = ?', 'external_sku = ?', ...tokens.map(() => 'name LIKE ?')];
        const likes = tokens.map((token) => `%${token}%`);
        const matched = tokens.length ? `(${tokens.map(() => '(name LIKE ?)').join(' + ')}) DESC, ` : '';
        return this.dataSource.query(`SELECT id, name, sku, external_sku FROM products
       WHERE tenant_id = ? AND is_active = 1 AND (${conditions.join(' OR ')})
       ORDER BY ${matched}name LIMIT ${Number(limit) || 40}`, [tenantId, raw, raw, ...likes, ...likes]);
    }
    async loadProducts(tenantId, ids) {
        if (!ids.length)
            return new Map();
        const rows = await this.dataSource.query(`SELECT id, name, sku, external_sku FROM products WHERE tenant_id = ? AND is_active = 1 AND id IN (?)`, [tenantId, ids]);
        return new Map(rows.map((row) => [row.id, { id: row.id, name: row.name, sku: row.sku }]));
    }
    async loadAliases(tenantId, scopes, keys) {
        const unique = Array.from(new Set(keys.filter(Boolean)));
        if (!unique.length || !scopes.length)
            return new Map();
        const rows = await this.dataSource.query(`SELECT ref_key, product_id, customer_id FROM ai_order_aliases
       WHERE tenant_id = ? AND customer_id IN (?) AND ref_key IN (?)`, [tenantId, scopes, unique]);
        const map = new Map();
        for (const row of rows.sort((a, b) => scopes.indexOf(a.customer_id) - scopes.indexOf(b.customer_id))) {
            if (!map.has(row.ref_key))
                map.set(row.ref_key, row.product_id);
        }
        return map;
    }
    readAttachments(files) {
        if (files.length > MAX_IMAGES)
            throw new common_1.BadRequestException(`Sube máximo ${MAX_IMAGES} archivos por mensaje.`);
        return files.map((file) => {
            const name = String(file.originalname || 'archivo');
            if (ALLOWED_TYPES.includes(file.mimetype)) {
                if (file.size > MAX_IMAGE_BYTES)
                    throw new common_1.BadRequestException(`La imagen «${name}» pesa más de 5 MB.`);
                return { type: 'image', mediaType: file.mimetype, data: file.buffer.toString('base64') };
            }
            if (file.mimetype === 'application/pdf' || /\.pdf$/i.test(name)) {
                if (file.size > MAX_PDF_BYTES)
                    throw new common_1.BadRequestException(`El PDF «${name}» pesa más de 10 MB.`);
                return { type: 'document', data: file.buffer.toString('base64'), title: name.slice(0, 120) };
            }
            if (SHEET_EXTENSIONS.test(name) || /spreadsheet|excel|csv/i.test(file.mimetype)) {
                if (file.size > MAX_SHEET_BYTES)
                    throw new common_1.BadRequestException(`El archivo «${name}» pesa más de 5 MB.`);
                return { type: 'text', text: this.sheetToText(file.buffer, name) };
            }
            throw new common_1.BadRequestException(`«${name}» no se puede leer. Sube fotos, PDF o Excel.`);
        });
    }
    sheetToText(buffer, name) {
        let workbook;
        try {
            workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
        }
        catch {
            throw new common_1.BadRequestException(`No se pudo abrir «${name}». Revisa que sea un Excel o CSV válido.`);
        }
        let budget = MAX_SHEET_CHARS;
        const parts = [`Archivo de hoja de cálculo «${name}» (convertido a CSV):`];
        for (const sheetName of workbook.SheetNames) {
            if (budget <= 0)
                break;
            const csv = XLSX.utils
                .sheet_to_csv(workbook.Sheets[sheetName], { blankrows: false })
                .split('\n')
                .filter((row) => row.replace(/,/g, '').trim())
                .join('\n');
            if (!csv)
                continue;
            const chunk = csv.length > budget ? `${csv.slice(0, budget)}\n[… recortado]` : csv;
            budget -= chunk.length;
            parts.push(`--- Hoja «${sheetName}» ---\n${chunk}`);
        }
        if (parts.length === 1)
            parts.push('(sin datos)');
        return parts.join('\n');
    }
}
exports.OrderAssistantBase = OrderAssistantBase;
//# sourceMappingURL=order-assistant.base.js.map