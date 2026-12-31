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
var CreditNoteService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreditNoteService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const electronic_invoice_entity_1 = require("../../../entities/electronic-invoicing/electronic-invoice.entity");
const credit_note_request_entity_1 = require("../../../entities/sales-orders/credit-note-request.entity");
const sales_order_entity_1 = require("../../../entities/sales-orders/sales-order.entity");
const sales_order_delivery_drop_entity_1 = require("../../../entities/sales-orders/sales-order-delivery-drop.entity");
const customer_credit_ledger_service_1 = require("../../accounting/services/customer-credit-ledger.service");
const customer_debt_ledger_service_1 = require("../../accounting/services/customer-debt-ledger.service");
const electronic_invoice_service_1 = require("../../electronic-invoicing/services/electronic-invoice.service");
const cfdi_xml_parser_1 = require("../../electronic-invoicing/utils/cfdi-xml.parser");
const credit_note_lines_util_1 = require("../utils/credit-note-lines.util");
const credit_note_util_1 = require("../utils/credit-note.util");
const sales_order_creation_settings_service_1 = require("./sales-order-creation-settings.service");
const PENDING_LIMIT = 300;
const vigente = (alias) => `(${alias}.sat_status = 'Vigente' OR (COALESCE(${alias}.sat_status, '') <> 'Cancelado'
     AND ${alias}.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error')))`;
const income = (alias) => `${alias}.source_module = 'sales_orders' AND ${alias}.tipo_comprobante = 'I'
     AND ${alias}.invoice_role IN ('standard', 'merchandise') AND ${vigente(alias)}`;
const CUSTOMER = `COALESCE(NULLIF(c.fiscal_razon_social, ''), NULLIF(c.company_name, ''), TRIM(CONCAT_WS(' ', c.name, c.lastname)))`;
const person = (alias) => `NULLIF(TRIM(CONCAT_WS(' ', ${alias}.first_name, ${alias}.last_name)), '')`;
let CreditNoteService = CreditNoteService_1 = class CreditNoteService {
    dataSource;
    invoices;
    settings;
    debtLedger;
    creditLedger;
    logger = new common_1.Logger(CreditNoteService_1.name);
    constructor(dataSource, invoices, settings, debtLedger, creditLedger) {
        this.dataSource = dataSource;
        this.invoices = invoices;
        this.settings = settings;
        this.debtLedger = debtLedger;
        this.creditLedger = creditLedger;
    }
    async list(tenantId, query, canApprove, userId) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 25;
        const term = query.search?.trim();
        const like = term ? `%${term.replace(/[\\%_]/g, '\\$&')}%` : null;
        const filter = (invoiceAlias, noteAlias) => {
            const fields = [
                'c.name', 'c.fiscal_razon_social', 'c.company_name', 'c.fiscal_rfc', 'so.folio', `${invoiceAlias}.folio`,
                `CONCAT_WS('-', ${invoiceAlias}.series, ${invoiceAlias}.folio)`,
                ...(noteAlias ? [`${noteAlias}.folio`] : []),
            ];
            return {
                sql: `${query.customer_id ? 'AND so.customer_id = ?' : ''} ${like ? `AND (${fields.map((field) => `${field} LIKE ?`).join(' OR ')})` : ''}`,
                params: [...(query.customer_id ? [query.customer_id] : []), ...(like ? fields.map(() => like) : [])],
            };
        };
        const open = filter('ei');
        const issued = filter('inv', 'n');
        const [returns, requests, notes, [totals], [freeAmount], balance] = await Promise.all([
            this.pendingReturns(tenantId, open.sql, open.params),
            this.dataSource.query(`SELECT r.id, r.status, r.origin, r.reason_code, r.notes, r.amount, r.currency, r.created_at, r.approved_at,
                r.resolution_note, r.requested_by, r.\`lines\` AS items, so.id AS sales_order_id, so.folio AS order_folio,
                so.customer_id, ${CUSTOMER} AS customer, ei.id AS invoice_id, ei.series, ei.folio AS invoice_folio,
                ${person('u')} AS requested_by_name, ${person('a')} AS approved_by_name
           FROM credit_note_requests r
           INNER JOIN electronic_invoices ei ON ei.id = r.invoice_id AND ${vigente('ei')}
           INNER JOIN inv_s_sales_orders so ON so.id = r.sales_order_id
           INNER JOIN customers c ON c.id = so.customer_id
           LEFT JOIN users u ON u.id = r.requested_by
           LEFT JOIN users a ON a.id = r.approved_by
          WHERE r.tenant_id = ? AND (r.status IN ('approval', 'ready')
                OR (r.status = 'rejected' AND r.approved_at > NOW() - INTERVAL 15 DAY)) ${open.sql}
          ORDER BY r.created_at DESC LIMIT ${PENDING_LIMIT}`, [tenantId, ...open.params]),
            this.dataSource.query(`SELECT n.id, n.series, n.folio, n.total AS amount, n.currency, n.stamp_status, n.sat_status, n.metadata,
                COALESCE(n.stamped_at, n.created_at) AS stamped_at, so.id AS sales_order_id, so.folio AS order_folio,
                so.customer_id, ${CUSTOMER} AS customer, inv.id AS invoice_id, inv.series AS invoice_series,
                inv.folio AS invoice_folio, r.origin, r.reason_code, r.notes, r.\`lines\` AS items,
                ${person('u')} AS requested_by_name, ${person('a')} AS approved_by_name, ${person('s')} AS stamped_by_name
           FROM electronic_invoices n
           INNER JOIN inv_s_sales_orders so ON so.id = n.source_id
           INNER JOIN customers c ON c.id = so.customer_id
           LEFT JOIN electronic_invoices inv ON inv.id = n.related_invoice_id
           LEFT JOIN credit_note_requests r ON r.credit_note_id = n.id
           LEFT JOIN users u ON u.id = r.requested_by
           LEFT JOIN users a ON a.id = r.approved_by
           LEFT JOIN users s ON s.id = COALESCE(r.stamped_by, n.created_by)
          WHERE n.tenant_id = ? AND n.source_module = 'sales_orders' AND n.invoice_role = 'credit_note'
            AND n.stamp_status NOT IN ('pending_stamp', 'stamp_error') ${issued.sql}
          ORDER BY COALESCE(n.stamped_at, n.created_at) DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`, [tenantId, ...issued.params]),
            this.dataSource.query(`SELECT COUNT(*) AS total,
                COALESCE(SUM(CASE WHEN ${vigente('n')} AND COALESCE(n.stamped_at, n.created_at) >= DATE_FORMAT(NOW(), '%Y-%m-01') THEN n.total END), 0) AS month_amount,
                COUNT(CASE WHEN ${vigente('n')} AND COALESCE(n.stamped_at, n.created_at) >= DATE_FORMAT(NOW(), '%Y-%m-01') THEN 1 END) AS month_count
           FROM electronic_invoices n
           INNER JOIN inv_s_sales_orders so ON so.id = n.source_id
           INNER JOIN customers c ON c.id = so.customer_id
           LEFT JOIN electronic_invoices inv ON inv.id = n.related_invoice_id
          WHERE n.tenant_id = ? AND n.source_module = 'sales_orders' AND n.invoice_role = 'credit_note'
            AND n.stamp_status NOT IN ('pending_stamp', 'stamp_error') ${issued.sql}`, [tenantId, ...issued.params]),
            this.settings.getRules(tenantId).then((rules) => [rules.credit_note_free_amount]),
            this.creditBalance(tenantId, query.customer_id),
        ]);
        return {
            free_amount: freeAmount,
            can_approve: canApprove,
            credit_balance: balance,
            returns,
            requests: requests.map((row) => ({
                ...this.common(row),
                status: row.status,
                invoice_folio: invoiceFolio(row.series, row.invoice_folio),
                created_at: row.created_at,
                resolution_note: row.resolution_note,
                can_resolve: row.status === 'approval' && canApprove && row.requested_by !== userId,
            })),
            notes: notes.map((row) => {
                const metadata = json(row.metadata) ?? {};
                return {
                    ...this.common(row),
                    folio: invoiceFolio(row.series, row.folio),
                    invoice_folio: row.invoice_id ? invoiceFolio(row.invoice_series, row.invoice_folio) : null,
                    reason_text: row.reason_code ? null : (metadata.reason ?? null),
                    stamped_at: row.stamped_at,
                    stamped_by_name: row.stamped_by_name,
                    state: noteState(row),
                    demo: metadata.finkok_environment === 'demo',
                    applied: Number(metadata.applied_to_pending ?? 0),
                    in_favor: Number(metadata.customer_credit ?? 0),
                };
            }),
            total: Number(totals.total),
            month: { count: Number(totals.month_count), amount: Number(totals.month_amount) },
        };
    }
    async pendingCount(tenantId) {
        const [returns, rows] = await Promise.all([
            this.pendingReturns(tenantId, '', []),
            this.dataSource.query(`SELECT r.status, COUNT(*) AS total FROM credit_note_requests r
          INNER JOIN electronic_invoices ei ON ei.id = r.invoice_id AND ${vigente('ei')}
          WHERE r.tenant_id = ? AND r.status IN ('approval', 'ready') GROUP BY r.status`, [tenantId]),
        ]);
        const of = (status) => Number(rows.find((row) => row.status === status)?.total ?? 0);
        return { to_stamp: returns.length + of('ready'), to_approve: of('approval') };
    }
    async searchInvoices(tenantId, query) {
        const term = query.search?.trim();
        if (!query.customer_id && (term?.length ?? 0) < 2)
            return [];
        const like = term ? `%${term.replace(/[\\%_]/g, '\\$&')}%` : null;
        const fields = [
            'c.name', 'c.fiscal_razon_social', 'c.company_name', 'c.fiscal_rfc', 'ei.receptor_nombre', 'ei.rfc_receptor',
            'ei.folio', `CONCAT_WS('-', ei.series, ei.folio)`, 'so.folio',
        ];
        const rows = await this.dataSource.query(`SELECT ei.id, ei.series, ei.folio, ei.total, ei.currency, COALESCE(ei.stamped_at, ei.created_at) AS date,
              ${CUSTOMER} AS customer, so.folio AS order_folio,
              (SELECT GROUP_CONCAT(o.folio ORDER BY o.created_at SEPARATOR ', ')
                 FROM electronic_invoice_orders eo INNER JOIN inv_s_sales_orders o ON o.id = eo.sales_order_id
                WHERE eo.electronic_invoice_id = ei.id) AS grouped,
              (SELECT COALESCE(SUM(n.total), 0) FROM electronic_invoices n
                WHERE n.related_invoice_id = ei.id AND n.invoice_role = 'credit_note' AND ${vigente('n')}) AS credited
         FROM electronic_invoices ei
         INNER JOIN inv_s_sales_orders so ON so.id = ei.source_id
         INNER JOIN customers c ON c.id = so.customer_id
        WHERE ei.tenant_id = ? AND ${income('ei')}
          ${query.customer_id ? `AND (so.customer_id = ? OR EXISTS (
              SELECT 1 FROM electronic_invoice_orders eo INNER JOIN inv_s_sales_orders o ON o.id = eo.sales_order_id
               WHERE eo.electronic_invoice_id = ei.id AND o.customer_id = ?))` : ''}
          ${like ? `AND (${fields.map((field) => `${field} LIKE ?`).join(' OR ')} OR EXISTS (
              SELECT 1 FROM electronic_invoice_orders eo INNER JOIN inv_s_sales_orders o ON o.id = eo.sales_order_id
               WHERE eo.electronic_invoice_id = ei.id AND o.folio LIKE ?))` : ''}
        ORDER BY COALESCE(ei.stamped_at, ei.created_at) DESC LIMIT 40`, [
            tenantId,
            ...(query.customer_id ? [query.customer_id, query.customer_id] : []),
            ...(like ? [...fields.map(() => like), like] : []),
        ]);
        return rows.map((row) => ({
            id: row.id,
            folio: invoiceFolio(row.series, row.folio),
            customer: row.customer,
            orders: row.grouped || row.order_folio,
            date: row.date,
            currency: row.currency,
            total: Number(row.total),
            available: (0, credit_note_util_1.roundCreditMoney)(Math.max(0, Number(row.total) - Number(row.credited))),
        }));
    }
    async invoiceDetail(tenantId, invoiceId) {
        const context = await this.context(tenantId, invoiceId);
        const { invoice, concepts, orders, orderOf } = context;
        const [suggestion, rules, balances, [customer]] = await Promise.all([
            this.suggestion(tenantId, context),
            this.settings.getRules(tenantId),
            Promise.all(orders.map((order) => this.balance(tenantId, order))),
            this.dataSource.query(`SELECT c.id, ${CUSTOMER} AS name FROM customers c WHERE c.id = ?`, [orders[0].customer_id]),
        ]);
        return {
            id: invoice.id,
            folio: invoiceFolio(invoice.series, invoice.folio),
            date: invoice.stamped_at ?? invoice.created_at,
            customer: customer?.name ?? invoice.receptor_nombre,
            currency: invoice.currency || 'MXN',
            total: Number(invoice.total),
            available: context.available,
            orders: orders.map((order, index) => ({ id: order.id, folio: order.folio, pending: balances[index].pendingAfter })),
            concepts: concepts.map((concept) => ({
                index: concept.index,
                order_id: orderOf(concept).id,
                description: concept.description,
                unit: concept.unit,
                quantity: concept.quantity,
                remaining_quantity: concept.remaining_quantity,
                unit_price: Number((0, credit_note_lines_util_1.currentUnitPrice)(concept).toFixed(4)),
                tax_factor: concept.net > 0 ? concept.taxes.reduce((sum, tax) => sum + tax.importe, 0) / concept.net : 0,
            })),
            returned: suggestion && {
                lines: suggestion.lines,
                amount: suggestion.amount,
                unmatched: suggestion.unmatched,
                reason: suggestion.drops[0].reason,
            },
            free_amount: rules.credit_note_free_amount,
            free_used: this.unapprovedClaims(context),
        };
    }
    create(tenantId, userId, dto) {
        return this.exclusive(dto.invoice_id, async () => {
            const context = await this.context(tenantId, dto.invoice_id);
            const { invoice, concepts, orderOf } = context;
            let inputs = dto.lines;
            let suggestion = null;
            if (dto.from_return) {
                suggestion = await this.suggestion(tenantId, context);
                if (!suggestion)
                    throw new common_1.BadRequestException('Esta devolución ya tiene su nota de crédito.');
                if (!suggestion.unmatched)
                    inputs = suggestion.lines;
            }
            if (!inputs.length)
                throw new common_1.BadRequestException('Marca al menos un producto.');
            if (new Set(inputs.map((line) => line.concept)).size !== inputs.length) {
                throw new common_1.BadRequestException('Un producto está repetido.');
            }
            if (dto.reason === 'other' && !dto.notes?.trim())
                throw new common_1.BadRequestException('Escribe el motivo.');
            const groups = new Map();
            for (const input of inputs) {
                const concept = concepts.find((item) => item.index === input.concept);
                if (!concept)
                    throw new common_1.BadRequestException('Uno de los productos no está en la factura.');
                const line = userError(() => (0, credit_note_lines_util_1.creditNoteLine)(concept, input));
                const order = orderOf(concept);
                const group = groups.get(order.id) ?? { order, lines: [] };
                group.lines.push(line);
                groups.set(order.id, group);
            }
            const amountOf = (lines) => (0, credit_note_util_1.roundCreditMoney)(lines.reduce((sum, line) => sum + line.total, 0));
            const total = amountOf([...groups.values()].flatMap((group) => group.lines));
            if (total > context.available + 0.05) {
                throw new common_1.BadRequestException(`El importe supera lo disponible de la factura ($${context.available.toFixed(2)}).`);
            }
            if (suggestion && total > suggestion.amount + 1) {
                throw new common_1.BadRequestException(`Almacén confirmó $${suggestion.amount.toFixed(2)}. Si falta más producto, captúralo como reclamo.`);
            }
            const { credit_note_free_amount: free } = await this.settings.getRules(tenantId);
            const rate = invoice.currency === 'USD' ? Number(context.orders[0].exchange_rate) || 1 : 1;
            const claimed = (0, credit_note_util_1.roundCreditMoney)((this.unapprovedClaims(context) + total) * rate);
            const status = !suggestion && free != null && claimed > free + 0.009 ? 'approval' : 'ready';
            return this.dataSource.transaction(async (manager) => {
                const saved = [];
                for (const { order, lines } of groups.values()) {
                    saved.push(await manager.save(manager.create(credit_note_request_entity_1.CreditNoteRequest, {
                        tenant_id: tenantId,
                        customer_id: Number(order.customer_id),
                        invoice_id: invoice.id,
                        sales_order_id: order.id,
                        origin: suggestion ? 'return' : 'claim',
                        reason_code: dto.reason,
                        notes: dto.notes?.trim() || null,
                        status,
                        amount: amountOf(lines),
                        currency: invoice.currency || 'MXN',
                        lines,
                        requested_by: userId,
                    })));
                }
                for (const drop of suggestion?.drops ?? []) {
                    const request = saved.find((row) => row.sales_order_id === drop.sales_order_id) ?? saved[0];
                    await manager.update(sales_order_delivery_drop_entity_1.SalesOrderDeliveryDrop, { id: drop.id }, { credit_note_request_id: request.id });
                }
                return saved.map((row) => ({ id: row.id, status: row.status, amount: Number(row.amount) }));
            });
        });
    }
    async resolve(tenantId, userId, id, approve, note) {
        const request = await this.find(tenantId, id);
        if (request.status !== 'approval')
            throw new common_1.BadRequestException('Esta nota ya no espera autorización.');
        if (request.requested_by === userId)
            throw new common_1.ForbiddenException('La autoriza otra persona, no quien la pidió.');
        if (!approve && !note?.trim())
            throw new common_1.BadRequestException('Escribe por qué no se autoriza.');
        await this.move(request, approve ? 'ready' : 'rejected', {
            approved_by: userId,
            approved_at: new Date(),
            resolution_note: note?.trim() || null,
        });
    }
    async discard(tenantId, id) {
        const request = await this.find(tenantId, id);
        if (!['approval', 'ready', 'rejected'].includes(request.status)) {
            throw new common_1.BadRequestException('La nota ya está timbrada. Para quitarla hay que cancelarla en el SAT.');
        }
        await this.exclusive(request.invoice_id, () => this.move(request, 'discarded', {}));
    }
    async stamp(tenantId, userId, id) {
        const { invoice_id } = await this.find(tenantId, id);
        return this.exclusive(invoice_id, async () => {
            const request = await this.find(tenantId, id);
            if (request.status === 'approval')
                throw new common_1.BadRequestException('Falta que la autoricen.');
            if (request.status !== 'ready')
                throw new common_1.BadRequestException('Esta nota ya no está pendiente de timbrar.');
            const context = await this.context(tenantId, invoice_id, request.id);
            const { invoice, parsed, concepts } = context;
            const order = context.orders.find((row) => row.id === request.sales_order_id);
            if (!order)
                throw new common_1.BadRequestException('La orden ya no está en la factura.');
            if (!invoice.uuid)
                throw new common_1.BadRequestException('La factura no tiene UUID para relacionar la nota.');
            const amount = Number(request.amount);
            if (amount > context.available + 0.05) {
                throw new common_1.BadRequestException(`La factura solo tiene $${context.available.toFixed(2)} por acreditar.`);
            }
            for (const line of request.lines) {
                const concept = concepts.find((item) => item.index === line.concept);
                if (!concept || line.base > concept.remaining_base + 0.009) {
                    throw new common_1.BadRequestException(`${line.description}: ya tiene otra nota. Quita esta y captúrala de nuevo.`);
                }
            }
            const siblings = await this.invoices.findBySource(tenantId, 'sales_orders', order.id);
            const already = siblings.find((row) => row.metadata?.credit_note_request_id === request.id && this.invoices.isCfdiVigente(row));
            if (already) {
                await this.markStamped(request.id, already.id, userId);
                return { id: already.id, folio: invoiceFolio(already.series, already.folio), total: Number(already.total), applied: 0, in_favor: 0 };
            }
            const folio = (0, credit_note_util_1.nextCreditNoteFolio)(order.folio, siblings.map((row) => row.folio));
            const currency = (invoice.currency || 'MXN').toUpperCase();
            const built = userError(() => (0, credit_note_lines_util_1.buildCreditNoteCfdi)({
                series: invoice.series,
                folio,
                currency,
                exchangeRate: order.exchange_rate,
                relatedUuid: invoice.uuid,
                parsed,
                concepts,
                lines: request.lines,
            }));
            const effect = (0, credit_note_util_1.creditNoteIncrement)({
                orderTotal: Number(order.total || 0),
                amountPaid: await this.paid(tenantId, order.id),
                previousNotesTotal: this.ownNotes(siblings, order.id),
                noteTotal: built.total,
            });
            const environment = invoice.metadata?.finkok_environment;
            const note = await this.invoices.stamp(tenantId, userId, {
                fiscal_configuration_id: invoice.fiscal_configuration_id,
                source_module: 'sales_orders',
                source_id: order.id,
                xml: built.xml,
                rfc_receptor: invoice.rfc_receptor,
                receptor_nombre: invoice.receptor_nombre ?? undefined,
                subtotal: built.subtotal,
                total: built.total,
                series: invoice.series ?? undefined,
                folio,
                tipo_comprobante: 'E',
                currency,
                environment: environment === 'demo' || environment === 'production' ? environment : undefined,
                invoice_role: 'credit_note',
                related_invoice_id: invoice.id,
                relation_type: credit_note_util_1.CREDIT_NOTE_RELATION_TYPE,
                metadata: {
                    invoice_role: 'credit_note',
                    related_uuid: invoice.uuid,
                    relation_type: credit_note_util_1.CREDIT_NOTE_RELATION_TYPE,
                    related_invoice_id: invoice.id,
                    applied_to_pending: effect.appliedToPending,
                    customer_credit: effect.customerCredit,
                    credit_note_request_id: request.id,
                    reason: request.notes ?? request.reason_code,
                    sales_order_folio: order.folio,
                },
            });
            await this.markStamped(request.id, note.id, userId);
            await this.post(order, note.id, effect, folio, currency, userId);
            return {
                id: note.id,
                folio: invoiceFolio(note.series, note.folio),
                total: built.total,
                applied: effect.appliedToPending,
                in_favor: effect.customerCredit,
            };
        });
    }
    async markStamped(id, noteId, userId) {
        await this.dataSource
            .getRepository(credit_note_request_entity_1.CreditNoteRequest)
            .update({ id }, { status: 'stamped', credit_note_id: noteId, stamped_by: userId, stamped_at: new Date() });
    }
    async context(tenantId, invoiceId, exceptRequestId) {
        const invoice = await this.invoices.findOne(invoiceId, tenantId);
        if (invoice.source_module !== 'sales_orders' || !(0, credit_note_util_1.isCreditableIncomeInvoice)(invoice)) {
            throw new common_1.BadRequestException('Solo se puede hacer una nota de crédito de una factura de venta.');
        }
        if (!this.invoices.isCfdiVigente(invoice))
            throw new common_1.BadRequestException('La factura está cancelada.');
        const source = invoice.xml_stamped || invoice.xml_unsigned;
        if (!source)
            throw new common_1.BadRequestException('La factura se registró sin XML. Súbelo en la orden para hacer la nota.');
        let parsed;
        try {
            parsed = (0, cfdi_xml_parser_1.parseCfdiXmlForPdf)(source);
        }
        catch {
            throw new common_1.BadRequestException('El XML de la factura no se pudo leer.');
        }
        const { emisor, receptor } = parsed;
        if (!parsed.conceptos.length || !emisor.rfc || !emisor.regimenFiscal || !parsed.lugarExpedicion ||
            !receptor.rfc || !receptor.regimenFiscalReceptor || !receptor.domicilioFiscalReceptor) {
            throw new common_1.BadRequestException('Al XML de la factura le faltan datos fiscales para la nota.');
        }
        if (/<(?:[\w.-]+:)?Retencion\b/i.test(source)) {
            throw new common_1.BadRequestException('La factura tiene retenciones. Esa nota de crédito la hace el contador.');
        }
        const links = await this.dataSource.query('SELECT sales_order_id FROM electronic_invoice_orders WHERE tenant_id = ? AND electronic_invoice_id = ?', [tenantId, invoice.id]);
        const ids = [...new Set([invoice.source_id, ...links.map((link) => link.sales_order_id)])];
        const orders = await this.dataSource.getRepository(sales_order_entity_1.SalesOrder).find({
            where: { id: (0, typeorm_1.In)(ids), tenant_id: tenantId },
            order: { created_at: 'ASC' },
        });
        if (!orders.length)
            throw new common_1.NotFoundException('La orden de la factura ya no existe.');
        const main = orders.find((order) => order.id === invoice.source_id) ?? orders[0];
        const requests = await this.dataSource.getRepository(credit_note_request_entity_1.CreditNoteRequest).find({
            where: { tenant_id: tenantId, invoice_id: invoice.id, status: (0, typeorm_1.In)(['approval', 'ready', 'stamped']) },
        });
        const notes = await this.dataSource.getRepository(electronic_invoice_entity_1.ElectronicInvoice).find({
            where: { tenant_id: tenantId, related_invoice_id: invoice.id, invoice_role: 'credit_note' },
        });
        const active = notes.filter((note) => this.invoices.isCfdiVigente(note));
        const live = requests.filter((row) => row.id !== exceptRequestId &&
            (row.status !== 'stamped' || active.some((note) => note.id === row.credit_note_id)));
        const waiting = live.filter((row) => row.status !== 'stamped').reduce((sum, row) => sum + Number(row.amount), 0);
        return {
            invoice,
            parsed,
            concepts: (0, credit_note_lines_util_1.creditableConcepts)(parsed, live.flatMap((row) => row.lines)),
            orders,
            orderOf: (concept) => orders.find((order) => order.folio === concept.order_folio) ?? main,
            live,
            available: (0, credit_note_util_1.roundCreditMoney)(Math.max(0, Number(invoice.total) - (0, credit_note_util_1.sumVigenteCommercialCreditNotes)(active) - waiting)),
        };
    }
    unapprovedClaims(context) {
        return (0, credit_note_util_1.roundCreditMoney)(context.live
            .filter((row) => row.origin === 'claim' && !row.approved_by)
            .reduce((sum, row) => sum + Number(row.amount), 0));
    }
    async suggestion(tenantId, context) {
        const { orders, concepts, parsed, orderOf } = context;
        const orderIds = orders.map((order) => order.id);
        const rows = await this.dataSource.getRepository(sales_order_delivery_drop_entity_1.SalesOrderDeliveryDrop).find({
            where: { tenant_id: tenantId, sales_order_id: (0, typeorm_1.In)(orderIds), status: 'credit_note' },
            order: { created_at: 'ASC' },
        });
        const covered = await this.coveredRequests(rows.map((row) => row.credit_note_request_id));
        const drops = rows.filter((row) => !row.credit_note_request_id || !covered.has(row.credit_note_request_id));
        if (!drops.length)
            return null;
        const details = await this.dataSource.query(`SELECT d.id, d.sales_order_id, d.quantity, d.unit_price, d.custom_description, p.name, p.invoice_description
         FROM inv_s_sales_order_details d LEFT JOIN products p ON p.id = d.product_id
        WHERE d.sales_order_id IN (?) AND d.quantity > 0`, [orderIds]);
        const prices = parsed.conceptos.map((concept) => Number(concept.valorUnitario) || 0);
        const lines = [];
        let unmatched = 0;
        for (const order of orders) {
            const own = drops.filter((row) => row.sales_order_id === order.id);
            if (!own.length)
                continue;
            const match = (0, credit_note_lines_util_1.matchReturned)(concepts.filter((concept) => orderOf(concept).id === order.id), prices, details
                .filter((detail) => detail.sales_order_id === order.id)
                .map((detail, position) => ({
                position,
                names: [detail.custom_description, detail.invoice_description, detail.name].filter(Boolean),
                unit_price: Number(detail.unit_price),
                ordered: Number(detail.quantity),
                quantity: own
                    .filter((row) => row.sales_order_detail_id === detail.id)
                    .reduce((sum, row) => sum + Number(row.quantity), 0),
            })));
            lines.push(...match.lines);
            unmatched += match.unmatched;
        }
        return { drops, lines, unmatched, amount: (0, credit_note_util_1.roundCreditMoney)(drops.reduce((sum, row) => sum + Number(row.amount), 0)) };
    }
    async coveredRequests(ids) {
        const wanted = [...new Set(ids.filter((id) => !!id))];
        if (!wanted.length)
            return new Set();
        const rows = await this.dataSource.query(`SELECT r.id FROM credit_note_requests r LEFT JOIN electronic_invoices n ON n.id = r.credit_note_id
        WHERE r.id IN (?) AND (r.status IN ('approval', 'ready') OR (r.status = 'stamped' AND ${vigente('n')}))`, [wanted]);
        return new Set(rows.map((row) => row.id));
    }
    async pendingReturns(tenantId, where, params) {
        const rows = await this.dataSource.query(`SELECT so.id AS sales_order_id, so.folio AS order_folio, so.customer_id, ${CUSTOMER} AS customer,
              ei.id AS invoice_id, ei.series, ei.folio AS invoice_folio, ei.currency,
              SUM(d.amount) AS amount, COUNT(*) AS products, MIN(d.created_at) AS created_at
         FROM sales_order_delivery_drops d
         INNER JOIN inv_s_sales_orders so ON so.id = d.sales_order_id
         INNER JOIN customers c ON c.id = so.customer_id
         INNER JOIN electronic_invoices ei ON ei.id = (
           SELECT x.id FROM electronic_invoices x
            WHERE x.tenant_id = d.tenant_id AND ${income('x')}
              AND (x.source_id = so.id OR x.id IN (SELECT eo.electronic_invoice_id FROM electronic_invoice_orders eo
                                                    WHERE eo.tenant_id = d.tenant_id AND eo.sales_order_id = so.id))
            ORDER BY x.created_at DESC LIMIT 1)
         LEFT JOIN credit_note_requests r ON r.id = d.credit_note_request_id
         LEFT JOIN electronic_invoices n ON n.id = r.credit_note_id
        WHERE d.tenant_id = ? AND d.status = 'credit_note'
          AND NOT (r.id IS NOT NULL AND (r.status IN ('approval', 'ready') OR (r.status = 'stamped' AND ${vigente('n')})))
          ${where}
        GROUP BY so.id, ei.id
        ORDER BY created_at ASC LIMIT ${PENDING_LIMIT}`, [tenantId, ...params]);
        return rows.map((row) => ({
            sales_order_id: row.sales_order_id,
            order_folio: row.order_folio,
            customer_id: Number(row.customer_id),
            customer: row.customer,
            invoice_id: row.invoice_id,
            invoice_folio: invoiceFolio(row.series, row.invoice_folio),
            currency: row.currency,
            amount: Number(row.amount),
            products: Number(row.products),
            created_at: row.created_at,
        }));
    }
    async creditBalance(tenantId, customerId) {
        const rows = await this.dataSource.query(`SELECT currency, SUM(CASE WHEN entry_type = 'credit' THEN amount ELSE -amount END) AS amount
         FROM customer_credit_ledger WHERE tenant_id = ? ${customerId ? 'AND customer_id = ?' : ''} GROUP BY currency`, customerId ? [tenantId, customerId] : [tenantId]);
        return rows.map((row) => ({ currency: row.currency, amount: (0, credit_note_util_1.roundCreditMoney)(Number(row.amount)) })).filter((row) => row.amount > 0.009);
    }
    async paid(tenantId, orderId) {
        const [row] = await this.dataSource.query('SELECT COALESCE(SUM(amount), 0) AS paid FROM inv_s_sales_order_payments WHERE tenant_id = ? AND sales_order_id = ?', [tenantId, orderId]);
        return Number(row?.paid ?? 0);
    }
    ownNotes(invoices, orderId) {
        return (0, credit_note_util_1.sumVigenteCommercialCreditNotes)(invoices.filter((row) => row.source_id === orderId));
    }
    async balance(tenantId, order) {
        return (0, credit_note_util_1.splitCreditNoteEffect)({
            orderTotal: Number(order.total || 0),
            amountPaid: await this.paid(tenantId, order.id),
            creditNotesTotal: this.ownNotes(await this.invoices.findBySource(tenantId, 'sales_orders', order.id), order.id),
        });
    }
    async post(order, noteId, effect, folio, currency, userId) {
        try {
            await this.debtLedger.captureCreditNote({
                tenantId: order.tenant_id,
                salesOrderId: order.id,
                invoiceId: noteId,
                amount: effect.appliedToPending,
                userId,
            });
            if (order.fiscal_configuration_id) {
                await this.creditLedger.recordCredit({
                    tenantId: order.tenant_id,
                    customerId: order.customer_id,
                    fiscalConfigurationId: order.fiscal_configuration_id,
                    currency,
                    amount: effect.customerCredit,
                    salesOrderId: order.id,
                    electronicInvoiceId: noteId,
                    notes: `Nota de crédito ${folio}`,
                    userId,
                });
            }
        }
        catch (error) {
            this.logger.error(`Nota de crédito timbrada sin reflejar el saldo (${noteId}): ${error.message}`);
        }
    }
    async find(tenantId, id) {
        const request = await this.dataSource.getRepository(credit_note_request_entity_1.CreditNoteRequest).findOne({ where: { id, tenant_id: tenantId } });
        if (!request)
            throw new common_1.NotFoundException('Nota de crédito no encontrada');
        return request;
    }
    async move(request, status, changes) {
        const result = await this.dataSource
            .getRepository(credit_note_request_entity_1.CreditNoteRequest)
            .update({ id: request.id, status: request.status }, { status, ...changes });
        if (!result.affected)
            throw new common_1.BadRequestException('Alguien más ya movió esta nota. Actualiza la lista.');
    }
    common(row) {
        return {
            id: row.id,
            origin: row.origin,
            reason_code: row.reason_code,
            notes: row.notes,
            amount: Number(row.amount),
            currency: row.currency,
            sales_order_id: row.sales_order_id,
            order_folio: row.order_folio,
            customer_id: Number(row.customer_id),
            customer: row.customer,
            invoice_id: row.invoice_id,
            requested_by_name: row.requested_by_name,
            approved_by_name: row.approved_by_name,
            lines: (json(row.items) ?? []).map((line) => ({
                description: line.description,
                unit: line.unit,
                quantity: line.quantity,
                unit_price: line.unit_price,
                total: line.total,
            })),
        };
    }
    async exclusive(invoiceId, action) {
        const runner = this.dataSource.createQueryRunner();
        const key = `credit-note:${invoiceId}`;
        try {
            const [row] = await runner.query('SELECT GET_LOCK(?, 0) AS free', [key]);
            if (Number(row?.free) !== 1) {
                throw new common_1.BadRequestException('Alguien más está haciendo una nota de esta factura. Espera un momento.');
            }
            try {
                return await action();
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
exports.CreditNoteService = CreditNoteService;
exports.CreditNoteService = CreditNoteService = CreditNoteService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        electronic_invoice_service_1.ElectronicInvoiceService,
        sales_order_creation_settings_service_1.SalesOrderCreationSettingsService,
        customer_debt_ledger_service_1.CustomerDebtLedgerService,
        customer_credit_ledger_service_1.CustomerCreditLedgerService])
], CreditNoteService);
function invoiceFolio(series, folio) {
    return [series, folio].filter(Boolean).join('-') || 'Sin folio';
}
function json(value) {
    return typeof value === 'string' ? JSON.parse(value) : (value ?? null);
}
function noteState(row) {
    if (row.sat_status === 'Cancelado' || row.stamp_status === 'cancelled')
        return 'cancelled';
    return row.stamp_status === 'cancel_pending' ? 'cancelling' : 'live';
}
function userError(action) {
    try {
        return action();
    }
    catch (error) {
        throw new common_1.BadRequestException(error.message);
    }
}
//# sourceMappingURL=credit-note.service.js.map