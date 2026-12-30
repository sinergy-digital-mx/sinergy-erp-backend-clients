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
var PriceListFormatService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PriceListFormatService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const typeorm_1 = require("typeorm");
const s3_service_1 = require("../../../common/services/s3.service");
const agent_loop_service_1 = require("../../ai/services/agent-loop.service");
const ai_client_service_1 = require("../../ai/services/ai-client.service");
const price_list_format_prompts_1 = require("../utils/price-list-format.prompts");
const price_list_layout_util_1 = require("../utils/price-list-layout.util");
const price_list_sample_util_1 = require("../utils/price-list-sample.util");
const price_list_export_service_1 = require("./price-list-export.service");
const PREVIEW_ROWS = 40;
const MAX_FILES = 3;
let PriceListFormatService = PriceListFormatService_1 = class PriceListFormatService {
    dataSource;
    exporter;
    ai;
    loop;
    s3;
    logger = new common_1.Logger(PriceListFormatService_1.name);
    constructor(dataSource, exporter, ai, loop, s3) {
        this.dataSource = dataSource;
        this.exporter = exporter;
        this.ai = ai;
        this.loop = loop;
        this.s3 = s3;
    }
    async list(tenantId, listId) {
        return (await this.rows(tenantId, listId)).map((row) => ({
            customer_id: row.customer_id || null,
            customer_name: row.customer_name,
            layout: (0, price_list_layout_util_1.normalizeLayout)(parseJson(row.layout)),
            instructions: row.instructions,
            sample_name: row.sample_name,
            updated_at: row.updated_at,
            updated_by_name: row.updated_by_name,
        }));
    }
    async resolver(tenantId, listId) {
        const layouts = new Map((await this.rows(tenantId, listId)).map((row) => [row.customer_id, (0, price_list_layout_util_1.normalizeLayout)(parseJson(row.layout))]));
        return (customerId) => {
            const own = customerId ? layouts.get(customerId) : undefined;
            return { layout: own ?? layouts.get('') ?? null, own: !!own };
        };
    }
    async turn(caller, listId, input) {
        await this.loop.ensureEnabled(caller.tenantId);
        const message = input.message.trim();
        if (!message && !input.files.length)
            throw new common_1.BadRequestException('Escribe cómo la quieres o adjunta un ejemplo.');
        if (input.files.length > MAX_FILES)
            throw new common_1.BadRequestException(`Adjunta máximo ${MAX_FILES} archivos.`);
        const customer = await this.customerName(caller.tenantId, input.customerId);
        const data = await this.exporter.loadCurrent(caller.tenantId, listId, false);
        const current = input.layout ? (0, price_list_layout_util_1.normalizeLayout)(input.layout) : price_list_layout_util_1.DEFAULT_LAYOUT;
        const samples = input.files.map((file) => ({
            name: file.originalname || 'ejemplo',
            mime: file.mimetype || '',
            buffer: file.buffer,
        }));
        if (!samples.length) {
            const saved = await this.savedSample(caller.tenantId, listId, input.customerId);
            if (saved)
                samples.push(saved);
        }
        const content = [];
        for (const sample of samples)
            content.push(await (0, price_list_sample_util_1.sampleToContent)(sample));
        content.push({ type: 'text', text: this.turnText(data, current, customer, input.history, message, samples.length > 0) });
        const response = await this.ai.structured(caller.tenantId, {
            system: price_list_format_prompts_1.FORMAT_SYSTEM,
            content,
            schema: price_list_format_prompts_1.FORMAT_SCHEMA,
            effort: 'medium',
            maxTokens: 24_000,
            timeoutMs: 240_000,
            refusalMessage: 'La IA no pudo atender esta solicitud. Descríbela de otra forma.',
        });
        const proposed = response.layout ?? {};
        const layout = (0, price_list_layout_util_1.normalizeLayout)(proposed.items_action === 'keep' ? { ...proposed, items: current.items } : proposed);
        return {
            reply: String(response.reply ?? '').trim() || 'Listo. Revisa la vista previa.',
            layout,
            preview: trimPreview(this.exporter.document(data, layout, customer)),
        };
    }
    async preview(tenantId, listId, layout, customerId) {
        const customer = await this.customerName(tenantId, customerId);
        const data = await this.exporter.loadCurrent(tenantId, listId, false);
        const normalized = layout ? (0, price_list_layout_util_1.normalizeLayout)(layout) : price_list_layout_util_1.DEFAULT_LAYOUT;
        return { layout: normalized, preview: trimPreview(this.exporter.document(data, normalized, customer)) };
    }
    async render(tenantId, listId, layout, format, customerId) {
        const customer = await this.customerName(tenantId, customerId);
        const data = await this.exporter.loadCurrent(tenantId, listId);
        return this.exporter.render(data, format, (0, price_list_layout_util_1.normalizeLayout)(layout), customer);
    }
    async save(caller, listId, input) {
        const { tenantId, userId } = caller;
        await this.exporter.requireList(tenantId, listId);
        await this.customerName(tenantId, input.customerId);
        if (!input.layout)
            throw new common_1.BadRequestException('Falta el formato.');
        const layout = (0, price_list_layout_util_1.normalizeLayout)(input.layout);
        const customerId = input.customerId ?? '';
        const previous = (await this.rows(tenantId, listId)).find((row) => row.customer_id === customerId);
        let sample = {
            sample_key: previous?.sample_key ?? null,
            sample_name: previous?.sample_name ?? null,
            sample_mime: previous?.sample_mime ?? null,
        };
        if (input.sample) {
            const { originalname, mimetype, buffer } = input.sample;
            await (0, price_list_sample_util_1.sampleToContent)({ name: originalname, mime: mimetype, buffer });
            sample = {
                sample_key: await this.s3.uploadEntityFile(tenantId, 'price_lists', listId, 'format_sample', buffer, originalname, mimetype),
                sample_name: originalname.slice(0, 255),
                sample_mime: mimetype.slice(0, 120),
            };
        }
        await this.dataSource.query(`INSERT INTO price_list_formats
         (id, tenant_id, price_list_id, customer_id, layout, instructions, sample_key, sample_name, sample_mime, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         layout = VALUES(layout), instructions = VALUES(instructions), sample_key = VALUES(sample_key),
         sample_name = VALUES(sample_name), sample_mime = VALUES(sample_mime), updated_by = VALUES(updated_by),
         updated_at = NOW()`, [
            (0, crypto_1.randomUUID)(),
            tenantId,
            listId,
            customerId,
            JSON.stringify(layout),
            input.instructions.trim().slice(0, 8000) || previous?.instructions || null,
            sample.sample_key,
            sample.sample_name,
            sample.sample_mime,
            userId,
        ]);
        if (previous?.sample_key && previous.sample_key !== sample.sample_key)
            await this.dropSample(previous.sample_key);
        return this.list(tenantId, listId);
    }
    async remove(tenantId, listId, customerId) {
        const row = (await this.rows(tenantId, listId)).find((item) => item.customer_id === (customerId ?? ''));
        if (!row)
            throw new common_1.NotFoundException('Ese formato ya no existe.');
        await this.dataSource.query(`DELETE FROM price_list_formats WHERE id = ? AND tenant_id = ?`, [row.id, tenantId]);
        if (row.sample_key)
            await this.dropSample(row.sample_key);
        return this.list(tenantId, listId);
    }
    async customerName(tenantId, customerId) {
        if (!customerId)
            return '';
        const [row] = await this.dataSource.query(`SELECT TRIM(CONCAT_WS(' ', name, lastname)) AS name FROM customers WHERE id = ? AND tenant_id = ?`, [customerId, tenantId]);
        if (!row)
            throw new common_1.NotFoundException('Cliente no encontrado.');
        return row.name;
    }
    rows(tenantId, listId) {
        return this.dataSource.query(`SELECT f.id, f.price_list_id, f.customer_id, f.layout, f.instructions, f.sample_key, f.sample_name, f.sample_mime,
              f.updated_at, NULLIF(TRIM(CONCAT_WS(' ', c.name, c.lastname)), '') AS customer_name,
              NULLIF(TRIM(CONCAT_WS(' ', u.first_name, u.last_name)), '') AS updated_by_name
       FROM price_list_formats f
       LEFT JOIN customers c ON c.id = f.customer_id AND c.tenant_id = f.tenant_id
       LEFT JOIN users u ON u.id = f.updated_by
       WHERE f.tenant_id = ? AND f.price_list_id = ?
       ORDER BY (f.customer_id = '') DESC, customer_name`, [tenantId, listId]);
    }
    async savedSample(tenantId, listId, customerId) {
        const rows = await this.rows(tenantId, listId);
        const row = [customerId ?? '', ''].map((id) => rows.find((item) => item.customer_id === id && item.sample_key)).find(Boolean);
        if (!row?.sample_key)
            return null;
        try {
            return {
                name: row.sample_name ?? 'ejemplo',
                mime: row.sample_mime ?? '',
                buffer: await this.s3.getFileBuffer(row.sample_key),
            };
        }
        catch (error) {
            this.logger.warn(`No se pudo leer el ejemplo de la lista ${listId}: ${error?.message}`);
            return null;
        }
    }
    async dropSample(key) {
        try {
            await this.s3.deleteFile(key);
        }
        catch (error) {
            this.logger.warn(`No se pudo borrar el ejemplo ${key}: ${error?.message}`);
        }
    }
    turnText(data, current, customer, history, message, hasSample) {
        const products = new Map();
        for (const row of data.rows) {
            const product = products.get(row.product_id) ?? { code: row.code, name: row.name, category: row.category, units: [] };
            product.units.push(row.uom);
            products.set(row.product_id, product);
        }
        const talk = history
            .slice(-12)
            .map((item) => `${item.role === 'assistant' ? 'IA' : 'Usuario'}: ${String(item.text ?? '').slice(0, 1500)}`)
            .join('\n');
        return [
            `Lista: ${data.list.name}. Empresa: ${data.company.name}. ${customer ? `Formato para el cliente ${customer}.` : 'Formato general de la lista.'}`,
            `Impuestos: ${data.has_taxes ? 'hay productos con IVA o IEPS' : 'ningún producto lleva impuestos'}.`,
            `Unidades: ${[...new Set(data.rows.map((row) => row.uom))].join(', ') || 'sin productos'}.`,
            `Productos (código | nombre | categoría | unidades):\n${[...products.values()]
                .map((item) => `${item.code} | ${item.name} | ${item.category} | ${item.units.join(', ')}`)
                .join('\n')}`,
            `Formato actual:\n${JSON.stringify(current)}`,
            ...(talk ? [`Conversación anterior:\n${talk}`] : []),
            ...(hasSample ? ['Arriba va el archivo de ejemplo del usuario.'] : []),
            `Mensaje nuevo: ${message.slice(0, 4000) || 'Hazla igual al ejemplo adjunto.'}`,
        ].join('\n\n');
    }
};
exports.PriceListFormatService = PriceListFormatService;
exports.PriceListFormatService = PriceListFormatService = PriceListFormatService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        price_list_export_service_1.PriceListExportService,
        ai_client_service_1.AiClientService,
        agent_loop_service_1.AgentLoopService,
        s3_service_1.S3Service])
], PriceListFormatService);
function trimPreview(document) {
    let left = PREVIEW_ROWS;
    const groups = [];
    for (const group of document.groups) {
        if (left <= 0)
            break;
        groups.push({ ...group, rows: group.rows.slice(0, left) });
        left -= group.rows.length;
    }
    return { ...document, groups };
}
function parseJson(value) {
    if (typeof value !== 'string')
        return value;
    try {
        return JSON.parse(value);
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=price-list-format.service.js.map