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
exports.PurchaseOrderAssistantService = void 0;
exports.vendorScope = vendorScope;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const purchase_order_vendor_invoice_util_1 = require("../../purchase-orders/utils/purchase-order-vendor-invoice.util");
const vendor_match_util_1 = require("../utils/vendor-match.util");
const purchase_order_assistant_prompts_1 = require("../utils/purchase-order-assistant.prompts");
const ai_client_service_1 = require("./ai-client.service");
const order_assistant_base_1 = require("./order-assistant.base");
const MAX_NOTES = 500;
const MAX_EXPENSES = 80;
const MAX_INVOICES = 20;
const CANDIDATES = 10;
const VENDOR_COLUMNS = 'id, name, company_name, legal_name, razon_social, rfc, tax_id, vendor_type';
let PurchaseOrderAssistantService = class PurchaseOrderAssistantService extends order_assistant_base_1.OrderAssistantBase {
    constructor(ai, dataSource) {
        super(ai, dataSource);
    }
    async turn(tenantId, input, files = []) {
        const attachments = this.readAttachments(files);
        if (!input.message.trim() && !attachments.length) {
            throw new common_1.BadRequestException('Escribe qué compraste o sube la factura o cotización del proveedor.');
        }
        const [chosenVendor, concepts] = await Promise.all([
            input.vendor_id ? this.loadVendor(tenantId, input.vendor_id) : Promise.resolve(null),
            this.usualConcepts(tenantId),
        ]);
        const extracted = await this.ai.structured(tenantId, {
            system: purchase_order_assistant_prompts_1.PURCHASE_ASSISTANT_SYSTEM,
            content: [...attachments, { type: 'text', text: this.turnText(input, chosenVendor, concepts) }],
            schema: purchase_order_assistant_prompts_1.PURCHASE_ASSISTANT_SCHEMA,
            maxTokens: 20000,
            timeoutMs: 150_000,
            refusalMessage: 'La IA no pudo leer este documento. Intenta con otro archivo o escribe la compra.',
        });
        const vendor = chosenVendor
            ? { status: 'found', hint: null, selected: chosenVendor, options: [] }
            : await this.resolveVendor(tenantId, extracted?.vendor_hint ?? null, extracted?.vendor_rfc ?? null);
        const vendorId = vendor.selected?.id ?? null;
        const rawLines = (Array.isArray(extracted?.lines) ? extracted.lines : [])
            .filter((line) => String(line?.ref ?? '').trim())
            .slice(0, order_assistant_base_1.MAX_LINES)
            .map((line) => ({ ...line, code: text(line.code, 80), search: text(line.search, 200) }));
        const resolved = await this.resolveLines(tenantId, rawLines, input.draft.lines ?? [], {
            aliasScopes: vendorId ? [vendorScope(vendorId)] : [],
            resolveSystem: purchase_order_assistant_prompts_1.PURCHASE_RESOLVE_SYSTEM,
            preferred: vendorId ? await this.vendorProducts(tenantId, vendorId) : [],
            strictMeasures: true,
            maxOptions: CANDIDATES,
        });
        const products = resolved.flatMap((line) => [line.product, ...line.options]).filter((item) => !!item);
        await this.attachStock(tenantId, input.billing_branch_id, products);
        return {
            reply: text(extracted?.reply, 2000) ?? 'Listo, revisa el borrador.',
            vendor,
            currency: extracted?.currency === 'USD' || extracted?.currency === 'MXN' ? extracted.currency : null,
            invoice_numbers: cleanInvoices(extracted?.invoice_numbers),
            pedimento_number: text(extracted?.pedimento_number, 30),
            customs_date: isoDate(extracted?.customs_date),
            customs_exchange_rate: positive(extracted?.customs_exchange_rate, 4),
            delivery_date: isoDate(extracted?.delivery_date),
            notes: text(extracted?.notes, MAX_NOTES),
            document_total: positive(extracted?.document_total, 2),
            lines: resolved.map((line, index) => ({
                ...line,
                code: rawLines[index].code,
                unit_cost: amount(rawLines[index].unit_cost, 4),
                amount: amount(rawLines[index].amount, 2),
                iva_percentage: percentage(rawLines[index].iva_percentage),
            })),
            expenses: cleanExpenses(extracted?.expenses),
        };
    }
    async review(tenantId, vendorId, productIds, invoices) {
        const [units, duplicates] = await Promise.all([
            this.productUnits(tenantId, vendorId, Array.from(new Set(productIds))),
            vendorId ? this.findDuplicates(tenantId, vendorId, cleanInvoices(invoices)) : Promise.resolve([]),
        ]);
        return { units, duplicates };
    }
    async learn(tenantId, vendorId, items) {
        await this.loadVendor(tenantId, vendorId);
        return this.saveAliases(tenantId, vendorScope(vendorId), items);
    }
    async loadVendor(tenantId, vendorId) {
        const rows = await this.dataSource.query(`SELECT ${VENDOR_COLUMNS} FROM vendors WHERE tenant_id = ? AND id = ? LIMIT 1`, [tenantId, vendorId]);
        if (!rows.length)
            throw new common_1.NotFoundException('Proveedor no encontrado');
        return toVendor(rows[0]);
    }
    async resolveVendor(tenantId, hint, rfc) {
        const name = text(hint, 200);
        if (!name && !rfc)
            return { status: 'missing', hint: null, selected: null, options: [] };
        const rows = await this.dataSource.query(`SELECT ${VENDOR_COLUMNS} FROM vendors WHERE tenant_id = ? AND (status IS NULL OR LOWER(status) <> 'inactive')`, [tenantId]);
        const match = (0, vendor_match_util_1.matchVendor)(name ?? '', rfc, rows);
        return {
            status: match.status,
            hint: name ?? rfc,
            selected: match.selected ? toVendor(match.selected) : null,
            options: match.options.map(toVendor),
        };
    }
    vendorProducts(tenantId, vendorId) {
        return this.dataSource.query(`SELECT p.id, p.name, p.sku, p.external_sku FROM products p
       WHERE p.tenant_id = ? AND p.is_active = 1
         AND p.id IN (SELECT c.product_id FROM product_vendor_costs c WHERE c.vendor_id = ?)
       ORDER BY p.name LIMIT 500`, [tenantId, vendorId]);
    }
    async findDuplicates(tenantId, vendorId, invoices) {
        if (!invoices.length)
            return [];
        const wanted = new Set(invoices.map(invoiceKey));
        const rows = await this.dataSource.query(`SELECT id, folio, vendor_invoice_number, vendor_invoice_numbers FROM inv_s_purchase_order_batch
         WHERE tenant_id = ? AND vendor_id = ? AND general_status <> 'Cancelada'
           AND (vendor_invoice_number IS NOT NULL OR vendor_invoice_numbers IS NOT NULL)`, [tenantId, vendorId]);
        return rows.flatMap((row) => {
            const stored = (0, purchase_order_vendor_invoice_util_1.parseStoredVendorInvoiceNumbers)(row.vendor_invoice_numbers, row.vendor_invoice_number);
            const invoice = stored.find((number) => wanted.has(invoiceKey(number)));
            return invoice ? [{ id: row.id, folio: row.folio, invoice }] : [];
        });
    }
    async productUnits(tenantId, vendorId, productIds) {
        if (!productIds.length)
            return [];
        const rows = await this.dataSource.query(`SELECT pu.product_id, pu.uom_catalog_id AS uom_id, u.name, c.cost, c.currency, c.iva_percentage
       FROM product_uoms pu
       JOIN products p ON p.id = pu.product_id AND p.tenant_id = ?
       JOIN uom_catalog u ON u.id = pu.uom_catalog_id
       LEFT JOIN product_vendor_costs c ON c.product_uom_id = pu.id AND c.vendor_id = ?
       WHERE pu.product_id IN (?)
       ORDER BY pu.is_base DESC, u.name`, [tenantId, vendorId ?? '', productIds]);
        return rows.map((row) => ({
            product_id: row.product_id,
            uom_id: row.uom_id,
            name: row.name,
            cost: row.cost == null ? null : Number(row.cost),
            currency: row.cost == null ? null : row.currency === 'USD' ? 'USD' : 'MXN',
            iva_percentage: row.iva_percentage == null ? null : Number(row.iva_percentage),
        }));
    }
    async usualConcepts(tenantId) {
        const rows = await this.dataSource.query(`SELECT concept FROM inv_s_purchase_order_landed_cost_line
       WHERE tenant_id = ? GROUP BY concept ORDER BY COUNT(*) DESC LIMIT 30`, [tenantId]);
        return rows.map((row) => row.concept);
    }
    turnText(input, vendor, concepts) {
        const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Tijuana' }).format(new Date());
        const history = (input.history ?? [])
            .slice(-12)
            .map((item) => `${item.role === 'user' ? 'Usuario' : 'Asistente'}: ${String(item.text ?? '').slice(0, 1500)}`)
            .join('\n');
        const { lines = [], expenses = [], ...header } = input.draft ?? {};
        const draft = {
            ...header,
            lines: lines.slice(0, order_assistant_base_1.MAX_LINES).map(({ product_id: _product, ...line }) => line),
            expenses: expenses.slice(0, MAX_EXPENSES),
        };
        return [
            `Hoy es ${today}.`,
            vendor ? `Proveedor ya elegido: ${vendor.name}` : 'Proveedor: aún no elegido.',
            concepts.length ? `Conceptos de gasto que ya usa la empresa: ${concepts.join(', ')}` : '',
            history ? `Conversación hasta ahora:\n${history}` : '',
            `Borrador actual: ${JSON.stringify(draft)}`,
            `Mensaje nuevo del usuario: ${input.message.trim() || '(solo envió archivos)'}`,
        ]
            .filter(Boolean)
            .join('\n\n');
    }
};
exports.PurchaseOrderAssistantService = PurchaseOrderAssistantService;
exports.PurchaseOrderAssistantService = PurchaseOrderAssistantService = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, typeorm_1.InjectDataSource)()),
    __metadata("design:paramtypes", [ai_client_service_1.AiClientService, typeorm_2.DataSource])
], PurchaseOrderAssistantService);
function vendorScope(vendorId) {
    return `vendor:${vendorId}`;
}
function toVendor(row) {
    const name = [row.company_name, row.razon_social, row.name].map((value) => String(value ?? '').trim()).find(Boolean) ?? 'Proveedor';
    return { id: row.id, name, detail: text(row.rfc, 20) ?? text(row.tax_id, 40), vendor_type: row.vendor_type ?? null };
}
function text(value, max) {
    return String(value ?? '').trim().slice(0, max) || null;
}
function amount(value, decimals) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0)
        return null;
    return Number(value.toFixed(decimals));
}
function positive(value, decimals) {
    return amount(value, decimals) || null;
}
function percentage(value) {
    const parsed = amount(value, 2);
    return parsed != null && parsed <= 100 ? parsed : null;
}
function isoDate(value) {
    const date = String(value ?? '').trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) ? date : null;
}
function invoiceKey(value) {
    return value.toUpperCase().replace(/[^A-Z0-9]/g, '');
}
function cleanInvoices(value) {
    const list = Array.isArray(value) ? value.map((item) => text(item, 60)).filter((item) => !!item) : [];
    return Array.from(new Map(list.map((item) => [invoiceKey(item), item])).values()).slice(0, MAX_INVOICES);
}
function cleanExpenses(value) {
    return (Array.isArray(value) ? value : [])
        .map((item) => ({
        concept: text(item?.concept, 120) ?? 'Gasto',
        amount: amount(item?.amount, 2),
        currency: (item?.currency === 'USD' ? 'USD' : 'MXN'),
        include_in_invoice: item?.include_in_invoice === true,
    }))
        .slice(0, MAX_EXPENSES);
}
//# sourceMappingURL=purchase-order-assistant.service.js.map