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
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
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
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalesOrderAssistantService = void 0;
exports.normalizeDeliveryTime = normalizeDeliveryTime;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const crypto_1 = require("crypto");
const typeorm_2 = require("typeorm");
const XLSX = __importStar(require("xlsx"));
const ai_client_service_1 = require("./ai-client.service");
const product_search_correction_util_1 = require("../../products/utils/product-search-correction.util");
const customer_match_util_1 = require("../utils/customer-match.util");
const order_match_util_1 = require("../utils/order-match.util");
const sales_order_assistant_prompts_1 = require("../utils/sales-order-assistant.prompts");
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_SHEET_BYTES = 5 * 1024 * 1024;
const MAX_SHEET_CHARS = 60000;
const MAX_IMAGES = 6;
const SHEET_EXTENSIONS = /\.(xlsx|xlsm|xls|csv|ods)$/i;
const MAX_OPTIONS = 5;
const MAX_NOTES = 500;
const MAX_LINES = 120;
let SalesOrderAssistantService = class SalesOrderAssistantService {
    ai;
    dataSource;
    constructor(ai, dataSource) {
        this.ai = ai;
        this.dataSource = dataSource;
    }
    async turn(tenantId, input, files = []) {
        const attachments = this.readAttachments(files);
        if (!input.message.trim() && !attachments.length) {
            throw new common_1.BadRequestException('Escribe qué necesitas o sube una captura, PDF o Excel del pedido.');
        }
        const customer = input.customer_id ? await this.loadCustomer(tenantId, input.customer_id) : null;
        const extracted = await this.ai.structured(tenantId, {
            system: sales_order_assistant_prompts_1.ASSISTANT_SYSTEM,
            content: [
                ...attachments,
                { type: 'text', text: this.turnText(input, customer) },
            ],
            schema: sales_order_assistant_prompts_1.ASSISTANT_EXTRACT_SCHEMA,
            maxTokens: 16000,
            refusalMessage: 'La IA no pudo leer este pedido. Intenta con otra captura o escríbelo.',
        });
        const rawLines = (Array.isArray(extracted?.lines) ? extracted.lines : [])
            .filter((line) => String(line?.ref ?? '').trim())
            .slice(0, MAX_LINES);
        const customerResult = customer
            ? { status: 'found', hint: null, selected: customer, options: [] }
            : await this.resolveCustomer(tenantId, extracted?.customer_hint ?? null);
        const customerId = customerResult.status === 'found' ? customerResult.selected?.id ?? null : null;
        const lines = await this.resolveLines(tenantId, customerId, rawLines, input.lines);
        await this.attachStock(tenantId, input.billing_branch_id ?? null, lines.flatMap((line) => [line.product, ...line.options]).filter((p) => !!p));
        const date = String(extracted?.delivery_date ?? '').trim();
        return {
            reply: String(extracted?.reply ?? '').trim() || 'Listo, revisa la tabla.',
            customer: customerResult,
            lines,
            delivery_date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
            delivery_time: normalizeDeliveryTime(extracted?.delivery_time),
            notes: String(extracted?.notes ?? '').trim().slice(0, MAX_NOTES) || null,
        };
    }
    async learn(tenantId, customerId, items) {
        const clean = items
            .map((item) => ({ key: (0, order_match_util_1.refKey)(item.ref), ref: String(item.ref ?? '').trim().slice(0, 255), product_id: String(item.product_id ?? '') }))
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
         ON DUPLICATE KEY UPDATE product_id = VALUES(product_id), ref_text = VALUES(ref_text), uses = uses + 1`, [(0, crypto_1.randomUUID)(), tenantId, customerId ?? '', item.key, item.ref, item.product_id]);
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
    async customerUnits(tenantId, customerId, productIds) {
        const ids = Array.from(new Set(productIds));
        if (!ids.length)
            return [];
        const rows = await this.dataSource.query(`SELECT pu.product_id, u.name,
              EXISTS (
                SELECT 1 FROM product_prices pp
                JOIN product_price_lists pl ON pl.id = pp.price_list_id AND pl.tenant_id = p.tenant_id AND pl.is_active = 1
                JOIN customer_price_lists cpl ON cpl.price_list_id = pl.id AND cpl.tenant_id = p.tenant_id AND cpl.customer_id = ?
                WHERE pp.product_uom_id = pu.id AND pp.price > 0
              ) AS in_list
       FROM product_uoms pu
       JOIN products p ON p.id = pu.product_id
       JOIN uom_catalog u ON u.id = pu.uom_catalog_id
       WHERE p.tenant_id = ? AND pu.product_id IN (?)
       ORDER BY pu.is_base DESC, pu.factor`, [customerId, tenantId, ids]);
        return rows.map((row) => ({ product_id: row.product_id, name: row.name, in_list: Number(row.in_list) === 1 }));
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
    async loadCustomer(tenantId, customerId) {
        const rows = await this.dataSource.query(`SELECT id, name, lastname, company_name, fiscal_razon_social FROM customers WHERE tenant_id = ? AND id = ? LIMIT 1`, [tenantId, customerId]);
        if (!rows.length)
            throw new common_1.NotFoundException('Cliente no encontrado');
        return toCustomer(rows[0]);
    }
    async resolveCustomer(tenantId, hint) {
        const text = String(hint ?? '').trim();
        if (!text)
            return { status: 'missing', hint: null, selected: null, options: [] };
        const tokens = (0, order_match_util_1.searchTokens)(text).slice(0, 4);
        if (!tokens.length)
            return { status: 'not_found', hint: text, selected: null, options: [] };
        const likes = tokens.map(() => `(name LIKE ? OR lastname LIKE ? OR company_name LIKE ? OR fiscal_razon_social LIKE ?)`);
        const params = tokens.flatMap((token) => Array(4).fill(`%${token}%`));
        const rows = await this.dataSource.query(`SELECT id, name, lastname, company_name, fiscal_razon_social FROM customers
       WHERE tenant_id = ? AND (${likes.join(' OR ')}) LIMIT 60`, [tenantId, ...params]);
        const scored = rows
            .map((row) => {
            const customer = toCustomer(row);
            const fullName = [row.name, row.lastname].map((part) => String(part ?? '').trim()).filter(Boolean).join(' ');
            const score = Math.max(compactScore(text, fullName), compactScore(text, String(row.name ?? '')), (0, order_match_util_1.matchScore)(text, { name: fullName }), (0, order_match_util_1.matchScore)(text, { name: String(row.name ?? '') }), (0, order_match_util_1.matchScore)(text, { name: String(row.company_name ?? '') }) * 0.95, (0, order_match_util_1.matchScore)(text, { name: String(row.fiscal_razon_social ?? '') }) * 0.9);
            return { customer, score };
        })
            .filter((item) => item.score >= 0.34)
            .sort((a, b) => b.score - a.score)
            .slice(0, MAX_OPTIONS);
        const decision = (0, order_match_util_1.obviousMatch)(scored.map((item) => item.score));
        if (decision === 'found')
            return { status: 'found', hint: text, selected: scored[0].customer, options: [] };
        if (!scored.length) {
            const all = await this.dataSource.query(`SELECT id, name, lastname, company_name, fiscal_razon_social FROM customers WHERE tenant_id = ?`, [tenantId]);
            const options = (0, customer_match_util_1.similarCustomers)(text, all, MAX_OPTIONS).map(toCustomer);
            return { status: options.length ? 'ambiguous' : 'not_found', hint: text, selected: null, options };
        }
        return { status: 'ambiguous', hint: text, selected: null, options: scored.map((item) => item.customer) };
    }
    async resolveLines(tenantId, customerId, rawLines, previous) {
        const chosen = new Map();
        for (const line of previous ?? []) {
            if (line?.product_id && line.ref)
                chosen.set((0, order_match_util_1.refKey)(line.ref), String(line.product_id));
        }
        const keys = rawLines.map((line) => (0, order_match_util_1.refKey)(line.ref));
        const aliases = await this.loadAliases(tenantId, customerId, keys);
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
            const rows = await this.findProductRows(tenantId, text, 80);
            const candidates = rows
                .map((row) => ({ id: row.id, name: row.name, sku: row.sku, score: (0, order_match_util_1.matchScore)(text, row) }))
                .filter((item) => item.score >= 0.34)
                .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'es'))
                .slice(0, MAX_OPTIONS);
            const decision = (0, order_match_util_1.obviousMatch)(candidates.map((item) => item.score));
            if (decision === 'found') {
                lines.push({ ...base, status: 'found', source: 'catalog', product: candidates[0], options: candidates.slice(1) });
            }
            else if (decision === 'not_found') {
                lines.push({ ...base, status: 'not_found', source: null, product: null, options: [] });
            }
            else {
                lines.push({ ...base, status: 'ambiguous', source: null, product: null, options: candidates });
                pending.push({ index: lines.length - 1, candidates });
            }
        }
        if (pending.length)
            await this.breakTies(tenantId, lines, pending);
        return lines;
    }
    async breakTies(tenantId, lines, pending) {
        const listing = pending
            .map((item, position) => {
            const options = item.candidates.map((candidate, i) => `   ${i + 1}. ${candidate.name}${candidate.sku ? ` [${candidate.sku}]` : ''}`).join('\n');
            const line = lines[item.index];
            return `#${position} Pedido: "${line.ref}"${line.unit ? ` (${line.unit})` : ''}\n${options}`;
        })
            .join('\n\n');
        let result = null;
        try {
            result = await this.ai.structured(tenantId, {
                system: sales_order_assistant_prompts_1.ASSISTANT_RESOLVE_SYSTEM,
                content: [{ type: 'text', text: listing }],
                schema: sales_order_assistant_prompts_1.ASSISTANT_RESOLVE_SCHEMA,
                maxTokens: 4000,
            });
        }
        catch {
            return;
        }
        for (const decision of result?.decisions ?? []) {
            const item = pending[decision.index];
            if (!item)
                continue;
            const line = lines[item.index];
            const choice = decision.choice != null ? item.candidates[decision.choice - 1] : undefined;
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
    async loadAliases(tenantId, customerId, keys) {
        const unique = Array.from(new Set(keys.filter(Boolean)));
        if (!unique.length)
            return new Map();
        const rows = await this.dataSource.query(`SELECT ref_key, product_id, customer_id FROM ai_order_aliases
       WHERE tenant_id = ? AND customer_id IN (?) AND ref_key IN (?)`, [tenantId, customerId ? [customerId, ''] : [''], unique]);
        const map = new Map();
        for (const row of rows.sort((a, b) => (a.customer_id === '' ? 1 : 0) - (b.customer_id === '' ? 1 : 0))) {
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
    turnText(input, customer) {
        const history = (input.history ?? [])
            .slice(-12)
            .map((item) => `${item.role === 'user' ? 'Usuario' : 'Asistente'}: ${String(item.text ?? '').slice(0, 1500)}`)
            .join('\n');
        const draft = (input.lines ?? []).slice(0, MAX_LINES).map((line) => ({
            ref: line.ref,
            quantity: line.quantity,
            unit: line.unit,
            note: line.note ?? null,
        }));
        const today = new Intl.DateTimeFormat('es-MX', {
            timeZone: 'America/Tijuana',
            weekday: 'long',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(new Date());
        const todayIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Tijuana' }).format(new Date());
        return [
            `Hoy es ${today} (${todayIso}).`,
            customer ? `Cliente ya elegido: ${customer.name}` : 'Cliente: aún no elegido.',
            history ? `Conversación hasta ahora:\n${history}` : '',
            `Pedido actual (renglones): ${JSON.stringify(draft)}`,
            `Notas generales actuales: ${JSON.stringify(input.notes?.trim() || null)}`,
            `Mensaje nuevo del usuario: ${input.message.trim() || '(solo envió imágenes)'}`,
        ]
            .filter(Boolean)
            .join('\n\n');
    }
};
exports.SalesOrderAssistantService = SalesOrderAssistantService;
exports.SalesOrderAssistantService = SalesOrderAssistantService = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, typeorm_1.InjectDataSource)()),
    __metadata("design:paramtypes", [ai_client_service_1.AiClientService,
        typeorm_2.DataSource])
], SalesOrderAssistantService);
function normalizeDeliveryTime(value) {
    const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(String(value ?? '').trim());
    if (!match || Number(match[1]) > 23 || Number(match[2]) > 59)
        return null;
    return `${match[1].padStart(2, '0')}:${match[2]}`;
}
function toCustomer(row) {
    const fullName = [row.name, row.lastname].map((part) => String(part ?? '').trim()).filter(Boolean).join(' ');
    const company = String(row.company_name ?? '').trim() || String(row.fiscal_razon_social ?? '').trim();
    const name = fullName || company || 'Cliente';
    const detail = company && normalizeName(company) !== normalizeName(name) ? company : null;
    return { id: String(row.id), name, detail };
}
function compactScore(query, name) {
    const a = normalizeName(query).replace(/[^a-z0-9]/g, '');
    const b = normalizeName(name).replace(/[^a-z0-9]/g, '');
    if (a.length < 3 || b.length < 3)
        return 0;
    if (a === b)
        return 1;
    if (Math.min(a.length, b.length) >= 4 && (b.startsWith(a) || a.startsWith(b)))
        return 0.8;
    return 0;
}
function normalizeName(value) {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}
//# sourceMappingURL=sales-order-assistant.service.js.map