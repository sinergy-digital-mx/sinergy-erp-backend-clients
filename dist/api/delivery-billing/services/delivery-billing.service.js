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
exports.DeliveryBillingService = exports.DELIVERY_BILLING_EVENT = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const customer_billing_class_1 = require("../../../entities/customers/customer-billing-class");
const customer_entity_1 = require("../../../entities/customers/customer.entity");
const sales_order_entity_1 = require("../../../entities/sales-orders/sales-order.entity");
const electronic_invoice_service_1 = require("../../electronic-invoicing/services/electronic-invoice.service");
const control_desk_settings_service_1 = require("../../realtime/control-desk-settings.service");
const realtime_gateway_1 = require("../../realtime/realtime.gateway");
const sales_order_desk_status_1 = require("../../sales-orders/sales-order-desk-status");
const current_delivery_util_1 = require("../../sales-orders/utils/current-delivery.util");
const order_document_service_1 = require("../../sales-orders/services/order-document.service");
const remission_service_1 = require("../../sales-orders/services/remission.service");
const sales_order_invoicing_service_1 = require("../../sales-orders/services/sales-order-invoicing.service");
const orders_invoice_util_1 = require("../../sales-orders/utils/orders-invoice.util");
const order_documents_util_1 = require("../utils/order-documents.util");
const driver_sheets_pdf_util_1 = require("../utils/driver-sheets-pdf.util");
exports.DELIVERY_BILLING_EVENT = 'delivery-billing:changed';
const ORDERS_SQL = `
  SELECT sh.id AS shipping_id, sh.folio AS shipping_folio, DATE_FORMAT(sh.shipping_date, '%Y-%m-%d') AS shipping_date,
         sh.status AS shipping_status, t.name AS truck_name, t.placa AS truck_placa, b.code AS branch_name,
         COALESCE(NULLIF(TRIM(CONCAT_WS(' ', u.first_name, u.last_name)), ''), u.email, sh.external_carrier_name) AS driver_name,
         (SELECT ps.name FROM planner_shipments ps WHERE ps.shipping_id = sh.id LIMIT 1) AS planner_name,
         st.stop_sequence, st.redelivery_id, st.redelivery_number, so.id, so.folio, so.general_status, so.corroborated_at, so.total, so.currency, so.is_credit,
         so.fiscal_configuration_id, so.delivery_document, so.delivery_payment, so.advance_invoice_id,
         c.id AS customer_id, c.name AS customer_first, c.lastname AS customer_last, c.company_name, c.fiscal_rfc,
         c.fiscal_razon_social, c.fiscal_postal_code, c.fiscal_regimen, c.credit_enabled, c.billing_class, c.uses_remissions, r.name AS route_name,
         EXISTS (SELECT 1 FROM inv_s_sales_order_details d WHERE d.sales_order_id = so.id AND d.quantity <= 0) AS to_weigh
    FROM shippings sh
    JOIN shipping_stops st ON st.shipping_id = sh.id
    JOIN inv_s_sales_orders so ON so.id = st.sales_order_id
    LEFT JOIN customers c ON c.id = so.customer_id
    LEFT JOIN logistics_routes r ON r.id = c.default_route_id
    LEFT JOIN trucks t ON t.id = sh.truck_id
    LEFT JOIN users u ON u.id = sh.driver_id
    LEFT JOIN billing_branches b ON b.id = sh.origin_billing_branch_id
   WHERE sh.tenant_id = ?`;
let DeliveryBillingService = class DeliveryBillingService {
    dataSource;
    rules;
    documents;
    invoicing;
    invoices;
    remissions;
    realtime;
    constructor(dataSource, rules, documents, invoicing, invoices, remissions, realtime) {
        this.dataSource = dataSource;
        this.rules = rules;
        this.documents = documents;
        this.invoicing = invoicing;
        this.invoices = invoices;
        this.remissions = remissions;
        this.realtime = realtime;
    }
    async list(tenantId, query) {
        await this.assertEnabled(tenantId);
        const params = [tenantId, query.from.slice(0, 10), query.to.slice(0, 10)];
        let where = ` AND sh.status IN ('Creado', 'En Ruta', 'Completado') AND sh.shipping_date BETWEEN ? AND ?`;
        if (query.billing_branch_id) {
            where += ' AND sh.origin_billing_branch_id = ?';
            params.push(query.billing_branch_id);
        }
        return { shipments: await this.shipments(tenantId, where, params) };
    }
    async shipments(tenantId, where, params) {
        const rows = await this.dataSource.query(`${ORDERS_SQL}${where} ORDER BY sh.shipping_date, sh.created_at, st.stop_sequence`, params);
        const ids = [...new Set(rows.map((row) => row.id))];
        const [documents, balances] = await Promise.all([
            (0, order_documents_util_1.loadOrderDocuments)(this.dataSource, tenantId, ids),
            (0, order_documents_util_1.loadOrderBalances)(this.dataSource, tenantId, ids),
        ]);
        const byShipping = new Map();
        for (const row of rows)
            byShipping.set(row.shipping_id, [...(byShipping.get(row.shipping_id) ?? []), row]);
        return [...byShipping.values()].map((list) => {
            const [first] = list;
            const orders = list.map((row) => {
                const document = (0, order_documents_util_1.currentDocument)(documents.get(row.id), row.redelivery_id);
                const person = [row.customer_first, row.customer_last].filter(Boolean).join(' ').trim();
                const terms = (0, order_documents_util_1.orderTerms)(row, (0, customer_billing_class_1.classIsCredit)(row.billing_class, Number(row.credit_enabled) === 1));
                const usesRemission = row.billing_class ? (0, customer_billing_class_1.classUsesRemission)(row.billing_class) : Number(row.uses_remissions) === 1;
                return {
                    id: row.id,
                    folio: (0, current_delivery_util_1.deliveryFolio)(row.folio, row.redelivery_number),
                    is_redelivery: !!row.redelivery_id,
                    sequence: Number(row.stop_sequence),
                    fiscal_configuration_id: row.fiscal_configuration_id,
                    customer_name: row.company_name?.trim() || person || 'Cliente',
                    fiscal_name: row.fiscal_razon_social?.trim() || null,
                    status: row.general_status,
                    assembled: !!row.corroborated_at || (0, sales_order_desk_status_1.isReadyToShipStatus)(row.general_status) || (0, sales_order_desk_status_1.isOnTruckStatus)(row.general_status),
                    to_weigh: Number(row.to_weigh) === 1,
                    total: Number(row.total) || 0,
                    balance: balances.get(row.id) ?? 0,
                    currency: row.currency || 'MXN',
                    billing_class: row.billing_class ?? null,
                    suggested: {
                        document: suggestedDocument(row.delivery_document, usesRemission),
                        as_public: (0, orders_invoice_util_1.isPublicCustomer)(row) || (0, customer_billing_class_1.classIsPublic)(row.billing_class),
                        payment: row.delivery_payment || (terms === 'credit' ? 'credit' : 'cash'),
                    },
                    missing_fiscal: (0, orders_invoice_util_1.missingFiscalData)(row),
                    public_customer: (0, orders_invoice_util_1.isPublicCustomer)(row),
                    has_advance: !!row.advance_invoice_id,
                    document,
                    documents: documents.get(row.id) ?? [],
                };
            });
            const ready = orders.filter((order) => order.document).length;
            return {
                id: first.shipping_id,
                folio: first.shipping_folio,
                date: first.shipping_date,
                status: first.shipping_status,
                driver_name: first.driver_name,
                unit: [first.truck_name, first.truck_placa].filter(Boolean).join(' · ') || null,
                branch_name: first.branch_name,
                route: first.planner_name || [...new Set(list.map((row) => row.route_name).filter(Boolean))].join(', ') || null,
                ready,
                total: orders.length,
                orders,
            };
        });
    }
    async create(tenantId, userId, orderId, dto) {
        await this.assertEnabled(tenantId);
        const runner = this.dataSource.createQueryRunner();
        const key = `order-billing:${orderId}`;
        try {
            const [row] = await runner.query('SELECT GET_LOCK(?, 0) AS free', [key]);
            if (Number(row?.free) !== 1) {
                throw new common_1.BadRequestException('El documento de esta orden ya se está generando. Espera un momento.');
            }
            try {
                return await this.createDocument(tenantId, userId, orderId, dto);
            }
            finally {
                await runner.query('SELECT RELEASE_LOCK(?)', [key]);
            }
        }
        finally {
            await runner.release();
        }
    }
    async createDocument(tenantId, userId, orderId, dto) {
        const order = await this.dataSource.getRepository(sales_order_entity_1.SalesOrder).findOne({
            where: { id: orderId, tenant_id: tenantId },
            relations: {
                customer: true,
                fiscal_configuration: true,
                billing_branch: true,
                warehouse: { billing_branch: true },
                line_items: { product: true, product_uom: { uom: true } },
            },
        });
        if (!order)
            throw new common_1.NotFoundException('Orden de venta no encontrada');
        if (order.general_status === 'Cancelada')
            throw new common_1.BadRequestException(`${order.folio} está cancelada.`);
        if (!order.corroborated_at && !(0, sales_order_desk_status_1.isReadyToShipStatus)(order.general_status) && !(0, sales_order_desk_status_1.isOnTruckStatus)(order.general_status)) {
            throw new common_1.BadRequestException(`${order.folio} todavía se está armando. Mesa de control debe confirmarla primero.`);
        }
        if ((order.line_items ?? []).some((line) => !(Number(line.quantity) > 0))) {
            throw new common_1.BadRequestException(`${order.folio} tiene productos por pesar. Captura los kilos antes de facturar.`);
        }
        const existing = (await (0, order_documents_util_1.loadOrderDocuments)(this.dataSource, tenantId, [order.id])).get(order.id) ?? [];
        const redelivery = dto.document === 'notice' ? await (0, current_delivery_util_1.openRedelivery)(this.dataSource.manager, order.id) : null;
        if (redelivery) {
            const own = existing.find((document) => document.redelivery_id === redelivery.id);
            if (own)
                throw new common_1.BadRequestException(`${(0, current_delivery_util_1.deliveryFolio)(order.folio, redelivery.number)} ya tiene ${own.folio}.`);
            const { folio } = await this.documents.create(tenantId, userId, order.id, 'N', dto.payment === 'cash', redelivery.id);
            this.changed(tenantId);
            return { folio, invoice_id: null };
        }
        const invoice = existing.find((document) => (0, order_documents_util_1.isInvoiceKind)(document.kind));
        if (invoice)
            throw new common_1.BadRequestException(`${order.folio} ya tiene factura (${invoice.folio}).`);
        const collectsCash = dto.payment === 'cash';
        if (collectsCash && (order.currency || 'MXN') !== 'MXN') {
            throw new common_1.BadRequestException('El chofer solo cobra en efectivo órdenes en pesos.');
        }
        if (dto.document !== 'invoice') {
            const current = (0, order_documents_util_1.currentDocument)(existing);
            if (current)
                throw new common_1.BadRequestException(`${order.folio} ya tiene ${current.folio}.`);
            const { folio } = await this.documents.create(tenantId, userId, order.id, dto.document === 'remission' ? 'RE' : 'N', collectsCash);
            this.changed(tenantId);
            return { folio, invoice_id: null };
        }
        if ((order.currency || 'MXN') !== 'MXN') {
            throw new common_1.BadRequestException(`${order.folio} está en dólares. Factúrala desde la orden.`);
        }
        if (!order.customer)
            throw new common_1.BadRequestException('La orden no tiene cliente.');
        const paidNow = dto.payment === 'cash' || dto.payment === 'transfer';
        const built = (0, orders_invoice_util_1.buildOrdersInvoice)({
            orders: [order],
            customer: order.customer,
            serie: 'CN',
            uso_cfdi: dto.uso_cfdi || 'G01',
            regimen_fiscal: dto.regimen_fiscal,
            as_public: dto.as_public ?? (0, customer_billing_class_1.classIsPublic)(order.customer.billing_class),
            metodo_pago: paidNow ? 'PUE' : 'PPD',
            forma_pago: dto.payment === 'cash' ? '01' : dto.payment === 'transfer' ? '03' : undefined,
        });
        const stamped = await this.invoicing.stampInvoice(order.id, tenantId, userId, { xml: built.xml, tipo_comprobante: 'I' }, { terms: dto.payment === 'credit' ? 'credit' : 'cash', collectsCash });
        if (dto.regimen_fiscal && !order.customer.fiscal_regimen) {
            await this.dataSource.getRepository(customer_entity_1.Customer).update({ id: order.customer.id, tenant_id: tenantId }, { fiscal_regimen: dto.regimen_fiscal });
        }
        this.changed(tenantId);
        return { folio: `${stamped.series}-${stamped.folio}`, invoice_id: stamped.id };
    }
    async cancel(tenantId, userId, documentId) {
        const [document] = await this.dataSource.query(`SELECT id, kind, number, sales_order_id FROM order_documents WHERE id = ? AND tenant_id = ? AND cancelled_at IS NULL`, [documentId, tenantId]);
        if (!document)
            throw new common_1.NotFoundException('Documento no encontrado');
        if ((0, order_documents_util_1.isInvoiceKind)(document.kind))
            throw new common_1.BadRequestException('Una factura se cancela desde la orden de venta.');
        const [trip] = await this.dataSource.query(`SELECT sh.folio FROM shipping_documents sd JOIN shippings sh ON sh.id = sd.shipping_id
        WHERE sd.sales_order_id = ? AND sd.folio = ? LIMIT 1`, [document.sales_order_id, (0, order_documents_util_1.documentFolio)(document.kind, Number(document.number))]);
        if (trip)
            throw new common_1.BadRequestException(`Ya salió con el chofer en ${trip.folio ?? 'un viaje'}. No se puede cancelar.`);
        await this.dataSource.query(`UPDATE order_documents SET cancelled_at = NOW(), cancelled_by = ? WHERE id = ?`, [userId, documentId]);
        this.changed(tenantId);
        return { cancelled: true };
    }
    async series(tenantId) {
        await this.assertEnabled(tenantId);
        return this.documents.series(tenantId);
    }
    async updateSeries(tenantId, dto) {
        await this.assertEnabled(tenantId);
        await this.documents.setNext(tenantId, dto.kind, dto.next_number, dto.fiscal_configuration_id);
        return this.documents.series(tenantId);
    }
    async documentPdf(tenantId, orderId, shippingId) {
        const documents = (await (0, order_documents_util_1.loadOrderDocuments)(this.dataSource, tenantId, [orderId])).get(orderId);
        const [stop] = shippingId
            ? await this.dataSource.query(`SELECT redelivery_id FROM shipping_stops WHERE tenant_id = ? AND shipping_id = ? AND sales_order_id = ? LIMIT 1`, [tenantId, shippingId, orderId])
            : [];
        const document = (0, order_documents_util_1.currentDocument)(documents, stop?.redelivery_id);
        if (!document)
            throw new common_1.NotFoundException('La orden todavía no tiene documento.');
        if (document.electronic_invoice_id) {
            return {
                buffer: await this.invoices.readPdfBuffer(document.electronic_invoice_id, tenantId),
                fileName: `${document.folio}.pdf`,
            };
        }
        return this.remissions.documentPdf(tenantId, orderId, document.folio, document.redelivery_id);
    }
    async driverSheet(tenantId, shippingId) {
        await this.assertEnabled(tenantId);
        const [shipment] = await this.shipments(tenantId, ' AND sh.id = ?', [tenantId, shippingId]);
        if (!shipment)
            throw new common_1.NotFoundException('Envío no encontrado');
        const pending = shipment.orders.filter((order) => !order.document);
        if (pending.length) {
            throw new common_1.BadRequestException(`Falta factura o remisión de: ${pending.map((order) => order.folio).join(', ')}.`);
        }
        const printed = await this.dataSource.query(`SELECT sales_order_id, amount_due FROM shipping_documents WHERE shipping_id = ? AND tenant_id = ?`, [shippingId, tenantId]);
        const due = new Map(printed.map((row) => [row.sales_order_id, Number(row.amount_due)]));
        const buffer = await (0, driver_sheets_pdf_util_1.renderSheet)((0, driver_sheets_pdf_util_1.buildDriverSheet)({
            ...shipment,
            rows: shipment.orders.map((order) => ({
                order: order.folio,
                customer: order.customer_name,
                folio: order.document.folio,
                kind: order.document.kind,
                cash: order.document.collects_cash ? due.get(order.id) ?? order.balance : 0,
            })),
        }));
        return { buffer, fileName: `Hoja-${shipment.folio ?? 'envio'}.pdf` };
    }
    async assertEnabled(tenantId) {
        const { billing_before_departure } = await this.rules.get(tenantId);
        if (!billing_before_departure) {
            throw new common_1.ForbiddenException('Facturación antes de salir no está activa en esta organización.');
        }
    }
    changed(tenantId) {
        this.realtime.emitToTenant(tenantId, exports.DELIVERY_BILLING_EVENT, {});
    }
};
exports.DeliveryBillingService = DeliveryBillingService;
exports.DeliveryBillingService = DeliveryBillingService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        control_desk_settings_service_1.ControlDeskSettingsService,
        order_document_service_1.OrderDocumentService,
        sales_order_invoicing_service_1.SalesOrderInvoicingService,
        electronic_invoice_service_1.ElectronicInvoiceService,
        remission_service_1.RemissionService,
        realtime_gateway_1.RealtimeGateway])
], DeliveryBillingService);
function suggestedDocument(onOrder, usesRemissions) {
    if (onOrder === 'invoice' || onOrder === 'remission')
        return onOrder;
    return usesRemissions ? 'remission' : 'invoice';
}
//# sourceMappingURL=delivery-billing.service.js.map