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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalesOrderAssistantService = void 0;
exports.normalizeDeliveryTime = normalizeDeliveryTime;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const ai_client_service_1 = require("./ai-client.service");
const order_assistant_base_1 = require("./order-assistant.base");
const customer_match_util_1 = require("../utils/customer-match.util");
const order_match_util_1 = require("../utils/order-match.util");
const sales_order_assistant_prompts_1 = require("../utils/sales-order-assistant.prompts");
const MAX_NOTES = 500;
let SalesOrderAssistantService = class SalesOrderAssistantService extends order_assistant_base_1.OrderAssistantBase {
    constructor(ai, dataSource) {
        super(ai, dataSource);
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
            .slice(0, order_assistant_base_1.MAX_LINES);
        const customerResult = customer
            ? { status: 'found', hint: null, selected: customer, options: [] }
            : await this.resolveCustomer(tenantId, extracted?.customer_hint ?? null);
        const customerId = customerResult.status === 'found' ? customerResult.selected?.id ?? null : null;
        const lines = await this.resolveLines(tenantId, rawLines, input.lines, {
            aliasScopes: customerId ? [customerId, ''] : [''],
            resolveSystem: sales_order_assistant_prompts_1.ASSISTANT_RESOLVE_SYSTEM,
        });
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
    learn(tenantId, customerId, items) {
        return this.saveAliases(tenantId, customerId ?? '', items);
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
            .slice(0, order_assistant_base_1.MAX_OPTIONS);
        const decision = (0, order_match_util_1.obviousMatch)(scored.map((item) => item.score));
        if (decision === 'found')
            return { status: 'found', hint: text, selected: scored[0].customer, options: [] };
        if (!scored.length) {
            const all = await this.dataSource.query(`SELECT id, name, lastname, company_name, fiscal_razon_social FROM customers WHERE tenant_id = ?`, [tenantId]);
            const options = (0, customer_match_util_1.similarCustomers)(text, all, order_assistant_base_1.MAX_OPTIONS).map(toCustomer);
            return { status: options.length ? 'ambiguous' : 'not_found', hint: text, selected: null, options };
        }
        return { status: 'ambiguous', hint: text, selected: null, options: scored.map((item) => item.customer) };
    }
    turnText(input, customer) {
        const history = (input.history ?? [])
            .slice(-12)
            .map((item) => `${item.role === 'user' ? 'Usuario' : 'Asistente'}: ${String(item.text ?? '').slice(0, 1500)}`)
            .join('\n');
        const draft = (input.lines ?? []).slice(0, order_assistant_base_1.MAX_LINES).map((line) => ({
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
    __metadata("design:paramtypes", [ai_client_service_1.AiClientService, typeorm_2.DataSource])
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