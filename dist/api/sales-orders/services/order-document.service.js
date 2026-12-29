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
var OrderDocumentService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderDocumentService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const uuid_1 = require("uuid");
const order_document_entity_1 = require("../../../entities/sales-orders/order-document.entity");
const company_folio_util_1 = require("../../billing/utils/company-folio.util");
const order_documents_util_1 = require("../../delivery-billing/utils/order-documents.util");
const control_desk_settings_service_1 = require("../../realtime/control-desk-settings.service");
const REMISSIONS_WITHOUT_FOLIO_SQL = `
  SELECT so.id, so.fiscal_configuration_id AS company_id FROM inv_s_sales_orders so
   WHERE so.tenant_id = ? AND so.id IN (?)
     AND (so.general_status IN ('Surtida', 'Entregada') OR EXISTS (
       SELECT 1 FROM shipping_stops st JOIN shippings sh ON sh.id = st.shipping_id
        WHERE st.sales_order_id = so.id AND sh.status IN ('En Ruta', 'Completado')))
     AND so.general_status <> 'Cancelada'
     AND NOT EXISTS (SELECT 1 FROM order_documents d WHERE d.sales_order_id = so.id AND d.cancelled_at IS NULL AND d.redelivery_id IS NULL)
   ORDER BY so.created_at, so.folio`;
let OrderDocumentService = OrderDocumentService_1 = class OrderDocumentService {
    dataSource;
    settings;
    logger = new common_1.Logger(OrderDocumentService_1.name);
    constructor(dataSource, settings) {
        this.dataSource = dataSource;
        this.settings = settings;
    }
    async stampNumbered(tenantId, userId, input, stamp) {
        const { billing_before_departure } = await this.settings.get(tenantId);
        if (!billing_before_departure) {
            return stamp({ xml: input.xml, series: input.series ?? undefined, folio: input.folio });
        }
        const terms = input.terms ?? (0, order_documents_util_1.orderTerms)(input.orders[0], !!input.customer?.credit_enabled);
        const kind = (0, order_documents_util_1.invoiceKind)(input.xml, terms);
        return this.numbered(tenantId, kind, input.orders[0].id, async (number) => {
            const folio = String(number);
            const invoice = await stamp({ xml: (0, order_documents_util_1.withSeriesAndFolio)(input.xml, kind, folio), series: kind, folio });
            return {
                result: invoice,
                rows: input.orders.map((order) => ({
                    orderId: order.id,
                    invoiceId: invoice.id,
                    collectsCash: input.collectsCash ?? order.delivery_payment === 'cash',
                })),
                userId,
            };
        });
    }
    async create(tenantId, userId, orderId, kind, collectsCash, redeliveryId = null) {
        return this.numbered(tenantId, kind, orderId, async (number) => ({
            result: { folio: (0, order_documents_util_1.documentFolio)(kind, number) },
            rows: [{ orderId, invoiceId: null, collectsCash, redeliveryId }],
            userId,
        }));
    }
    async createForRedelivery(tenantId, userId, orderId, redeliveryId) {
        if (!(await this.usesFolios(tenantId)))
            return;
        const documents = (await (0, order_documents_util_1.loadOrderDocuments)(this.dataSource, tenantId, [orderId])).get(orderId) ?? [];
        if (documents.some((document) => document.redelivery_id === redeliveryId))
            return;
        await this.create(tenantId, userId, orderId, 'N', !!(0, order_documents_util_1.currentDocument)(documents)?.collects_cash, redeliveryId);
    }
    async usesFolios(tenantId) {
        return (await this.settings.get(tenantId)).billing_before_departure;
    }
    async numberRemissions(tenantId, orderIds) {
        if (!orderIds.length || !(await this.usesFolios(tenantId)))
            return 0;
        const pending = (query) => query.query(REMISSIONS_WITHOUT_FOLIO_SQL, [tenantId, orderIds]);
        if (!(await pending(this.dataSource)).length)
            return 0;
        return this.exclusive(tenantId, 'RE', async (query) => {
            const orders = await pending(query);
            if (!orders.length)
                return 0;
            const perCompany = await (0, company_folio_util_1.foliosPerCompany)(query, tenantId);
            const groups = new Map();
            for (const order of orders) {
                const company = (perCompany && order.company_id) || '';
                groups.set(company, [...(groups.get(company) ?? []), order.id]);
            }
            for (const [company, ids] of groups) {
                const first = await this.next(query, tenantId, 'RE', company);
                await query.query(`INSERT INTO order_documents (id, tenant_id, fiscal_configuration_id, sales_order_id, kind, number, collects_cash) VALUES ?`, [ids.map((id, index) => [(0, uuid_1.v4)(), tenantId, company || null, id, 'RE', first + index, 0])]);
                await this.saveNext(query, tenantId, 'RE', company, first + ids.length);
            }
            return orders.length;
        });
    }
    async series(tenantId) {
        if (!(await (0, company_folio_util_1.foliosPerCompany)(this.dataSource, tenantId)))
            return this.seriesOf(tenantId, '');
        const companies = await Promise.all((await (0, company_folio_util_1.folioCompanies)(this.dataSource, tenantId)).map(async ({ id, razon_social }) => ({
            id,
            name: razon_social,
            ...(await this.seriesOf(tenantId, id)),
        })));
        return { ...(await this.seriesOf(tenantId, '')), companies };
    }
    async seriesOf(tenantId, company) {
        const entries = await Promise.all(order_document_entity_1.ORDER_DOCUMENT_KINDS.map(async (kind) => [kind, await this.next(this.dataSource, tenantId, kind, company)]));
        return Object.fromEntries(entries);
    }
    async setNext(tenantId, kind, nextNumber, companyId) {
        let company = '';
        if (await (0, company_folio_util_1.foliosPerCompany)(this.dataSource, tenantId)) {
            const own = (await (0, company_folio_util_1.folioCompanies)(this.dataSource, tenantId)).find((item) => item.id === companyId);
            if (!own)
                throw new common_1.BadRequestException('Elige la razón social de estos folios.');
            company = own.id;
        }
        await this.exclusive(tenantId, kind, async (query) => {
            const used = await this.lastUsed(query, tenantId, kind, company);
            if (nextNumber <= used) {
                throw new common_1.BadRequestException(`Ya existe ${(0, order_documents_util_1.documentFolio)(kind, used)}. El siguiente debe ser mayor.`);
            }
            await this.saveNext(query, tenantId, kind, company, nextNumber);
        });
    }
    numbered(tenantId, kind, orderId, action) {
        return this.exclusive(tenantId, kind, async (query) => {
            const company = await this.companyOf(query, tenantId, orderId);
            const number = await this.next(query, tenantId, kind, company);
            const { result, rows, userId } = await action(number);
            await this.saveNext(query, tenantId, kind, company, number + 1);
            try {
                for (const row of rows) {
                    await query.query(`INSERT INTO order_documents (id, tenant_id, fiscal_configuration_id, sales_order_id, kind, number, electronic_invoice_id, collects_cash, redelivery_id, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [(0, uuid_1.v4)(), tenantId, company || null, row.orderId, kind, number, row.invoiceId, row.collectsCash ? 1 : 0, row.redeliveryId ?? null, userId]);
                }
            }
            catch (error) {
                this.logger.error(`${(0, order_documents_util_1.documentFolio)(kind, number)}: ${error.message}`);
                if (!rows.some((row) => row.invoiceId))
                    throw error;
            }
            return result;
        });
    }
    async companyOf(query, tenantId, orderId) {
        if (!(await (0, company_folio_util_1.foliosPerCompany)(query, tenantId)))
            return '';
        const [order] = await query.query(`SELECT fiscal_configuration_id AS company_id FROM inv_s_sales_orders WHERE id = ? AND tenant_id = ?`, [
            orderId,
            tenantId,
        ]);
        return order?.company_id ?? '';
    }
    async next(query, tenantId, kind, company) {
        const [row] = await query.query(`SELECT next_number AS next FROM order_document_series WHERE tenant_id = ? AND kind = ? AND scope = ?`, [tenantId, kind, company]);
        return Math.max(Number(row?.next ?? 1), (await this.lastUsed(query, tenantId, kind, company)) + 1);
    }
    async lastUsed(query, tenantId, kind, company) {
        const [row] = company
            ? await query.query(`SELECT MAX(d.number) AS last FROM order_documents d JOIN inv_s_sales_orders so ON so.id = d.sales_order_id
            WHERE d.tenant_id = ? AND d.kind = ? AND COALESCE(d.fiscal_configuration_id, so.fiscal_configuration_id) = ?`, [tenantId, kind, company])
            : await query.query(`SELECT MAX(number) AS last FROM order_documents WHERE tenant_id = ? AND kind = ?`, [tenantId, kind]);
        return Number(row?.last ?? 0);
    }
    saveNext(query, tenantId, kind, company, next) {
        return query.query(`INSERT INTO order_document_series (tenant_id, kind, scope, next_number) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE next_number = VALUES(next_number)`, [tenantId, kind, company, next]);
    }
    async exclusive(tenantId, kind, action) {
        const runner = this.dataSource.createQueryRunner();
        const key = `odoc:${tenantId}:${kind}`;
        try {
            const [row] = await runner.query('SELECT GET_LOCK(?, 30) AS free', [key]);
            if (Number(row?.free) !== 1) {
                throw new common_1.BadRequestException('Se está generando otro documento de la misma serie. Intenta de nuevo.');
            }
            try {
                return await action(runner);
            }
            finally {
                await runner.query('SELECT RELEASE_LOCK(?)', [key]);
            }
        }
        finally {
            await runner.release();
        }
    }
};
exports.OrderDocumentService = OrderDocumentService;
exports.OrderDocumentService = OrderDocumentService = OrderDocumentService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        control_desk_settings_service_1.ControlDeskSettingsService])
], OrderDocumentService);
//# sourceMappingURL=order-document.service.js.map