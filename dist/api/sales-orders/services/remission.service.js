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
var RemissionService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RemissionService = void 0;
exports.remissionLines = remissionLines;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const customer_entity_1 = require("../../../entities/customers/customer.entity");
const electronic_invoice_order_entity_1 = require("../../../entities/electronic-invoicing/electronic-invoice-order.entity");
const sales_order_entity_1 = require("../../../entities/sales-orders/sales-order.entity");
const sales_order_payment_entity_1 = require("../../../entities/sales-orders/sales-order-payment.entity");
const global_invoice_util_1 = require("../../accounting/utils/global-invoice.util");
const fiscal_tax_policy_util_1 = require("../../billing/utils/fiscal-tax-policy.util");
const electronic_invoice_service_1 = require("../../electronic-invoicing/services/electronic-invoice.service");
const advance_cfdi_util_1 = require("../../electronic-invoicing/utils/advance-cfdi.util");
const self_invoice_cfdi_xml_util_1 = require("../../self-invoice/utils/self-invoice-cfdi-xml.util");
const credit_note_util_1 = require("../utils/credit-note.util");
const payment_complement_service_1 = require("./payment-complement.service");
const sales_order_creation_settings_service_1 = require("./sales-order-creation-settings.service");
const sales_order_service_1 = require("./sales-order.service");
const CUSTOMER_NAME_SQL = `COALESCE(NULLIF(c.company_name, ''), NULLIF(TRIM(CONCAT_WS(' ', c.name, c.lastname)), ''), 'Sin nombre')`;
const LIVE_SQL = `ei.stamp_status IN ('stamped', 'cancel_pending', 'cancel_error') AND COALESCE(ei.sat_status, '') <> 'Cancelado'
  AND COALESCE(ei.tipo_comprobante, 'I') = 'I'`;
const INVOICED_SQL = `(EXISTS (SELECT 1 FROM electronic_invoices ei WHERE ei.tenant_id = so.tenant_id
    AND ei.source_module = 'sales_orders' AND ei.source_id = so.id AND ${LIVE_SQL})
  OR EXISTS (SELECT 1 FROM electronic_invoice_orders eio INNER JOIN electronic_invoices ei ON ei.id = eio.electronic_invoice_id
    WHERE eio.tenant_id = so.tenant_id AND eio.sales_order_id = so.id AND ${LIVE_SQL})
  OR EXISTS (SELECT 1 FROM global_invoice_orders gio INNER JOIN global_invoices gi ON gi.id = gio.global_invoice_id
    WHERE gio.sales_order_id = so.id AND gi.status IN ('pending', 'active')))`;
const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
let RemissionService = RemissionService_1 = class RemissionService {
    dataSource;
    salesOrders;
    invoices;
    complements;
    settings;
    logger = new common_1.Logger(RemissionService_1.name);
    constructor(dataSource, salesOrders, invoices, complements, settings) {
        this.dataSource = dataSource;
        this.salesOrders = salesOrders;
        this.invoices = invoices;
        this.complements = complements;
        this.settings = settings;
    }
    async customers(tenantId, search) {
        await this.assertEnabled(tenantId);
        const term = search?.trim().slice(0, 80);
        const like = term ? `%${term.replace(/[\\%_]/g, '\\$&')}%` : null;
        const rows = await this.dataSource.query(`SELECT open.customer_id, open.customer_name, open.rfc, COUNT(*) AS orders_count,
              SUM(open.invoiced = 0) AS to_invoice, SUM(open.pending) AS pending
         FROM (
           SELECT c.id AS customer_id, ${CUSTOMER_NAME_SQL} AS customer_name, c.fiscal_rfc AS rfc,
                  ${INVOICED_SQL} AS invoiced,
                  IF(so.payment_status = 'Pagado', 0, GREATEST(so.total - COALESCE((SELECT SUM(p.amount)
                    FROM inv_s_sales_order_payments p WHERE p.sales_order_id = so.id), 0), 0)) AS pending
             FROM inv_s_sales_orders so
             INNER JOIN customers c ON c.id = so.customer_id AND c.uses_remissions = 1
            WHERE so.tenant_id = ? AND so.general_status <> 'Cancelada'
              ${like ? `AND (${CUSTOMER_NAME_SQL} LIKE ? OR c.fiscal_razon_social LIKE ? OR c.fiscal_rfc LIKE ? OR so.folio LIKE ?)` : ''}
         ) open
        WHERE open.invoiced = 0 OR open.pending > 0.009
        GROUP BY open.customer_id, open.customer_name, open.rfc
        ORDER BY pending DESC, open.customer_name LIMIT 100`, [tenantId, ...(like ? [like, like, like, like] : [])]);
        return {
            customers: rows.map((row) => ({
                customer_id: Number(row.customer_id),
                customer_name: String(row.customer_name),
                rfc: row.rfc || null,
                orders_count: Number(row.orders_count),
                to_invoice: Number(row.to_invoice),
                pending: round(Number(row.pending)),
            })),
        };
    }
    async orders(tenantId, customerId) {
        await this.assertEnabled(tenantId);
        const customer = await this.customer(tenantId, customerId);
        const rows = await this.dataSource.query(`SELECT so.id FROM inv_s_sales_orders so
        WHERE so.tenant_id = ? AND so.customer_id = ? AND so.general_status <> 'Cancelada'
          AND (so.payment_status <> 'Pagado' OR NOT ${INVOICED_SQL})
        ORDER BY so.created_at, so.folio LIMIT 300`, [tenantId, customerId]);
        const states = await this.states(tenantId, rows.map((row) => row.id));
        return {
            customer: {
                id: customer.id,
                name: customer.company_name || [customer.name, customer.lastname].filter(Boolean).join(' '),
                razon_social: customer.fiscal_razon_social ?? null,
                rfc: customer.fiscal_rfc ?? null,
                postal_code: (0, advance_cfdi_util_1.fiveDigitPostalCode)(customer.fiscal_postal_code) || null,
                regimen: customer.fiscal_regimen ?? null,
            },
            orders: states
                .filter((state) => !state.invoice || state.pending > 0.009)
                .map(({ order, invoice, paid, pending, toWeigh }) => ({
                id: order.id,
                folio: order.folio,
                created_at: order.created_at,
                general_status: order.general_status,
                fiscal_configuration_id: order.fiscal_configuration_id,
                issuer: order.fiscal_razon_social,
                currency: order.currency || 'MXN',
                products: (order.line_items ?? []).length,
                total: round(Number(order.total)),
                paid,
                pending,
                to_weigh: toWeigh,
                invoice: invoice
                    ? { id: invoice.id, folio: [invoice.series, invoice.folio].filter(Boolean).join('-'), ppd: this.isPpd(invoice.xml_stamped) }
                    : null,
            })),
        };
    }
    invoice(tenantId, userId, dto) {
        return this.exclusive(tenantId, dto.customer_id, async () => {
            const customer = await this.customer(tenantId, dto.customer_id);
            const states = await this.selected(tenantId, dto.customer_id, dto.order_ids);
            for (const { order, invoice, toWeigh } of states) {
                if (invoice)
                    throw new common_1.BadRequestException(`${order.folio} ya tiene factura.`);
                if (toWeigh)
                    throw new common_1.BadRequestException(`${order.folio} tiene productos por pesar. Captura los kilos antes de facturar.`);
                await (0, global_invoice_util_1.assertSalesOrderNotInGlobalInvoice)(this.dataSource.manager, tenantId, order.id);
            }
            const orders = states.map((state) => state.order);
            const [first] = orders;
            if (orders.some((order) => order.fiscal_configuration_id !== first.fiscal_configuration_id)) {
                throw new common_1.BadRequestException('Las remisiones son de distintas razones sociales. Factúralas por separado.');
            }
            if (orders.some((order) => (order.currency || 'MXN') !== 'MXN')) {
                throw new common_1.BadRequestException('Solo se facturan juntas remisiones en pesos.');
            }
            if (orders.some((order) => order.advance_invoice_id)) {
                throw new common_1.BadRequestException('Una de las órdenes tiene anticipo. Factúrala desde su detalle.');
            }
            const fiscal = first.fiscal_configuration;
            const branch = first.billing_branch ?? first.warehouse?.billing_branch ?? null;
            const lugarExpedicion = (0, advance_cfdi_util_1.fiveDigitPostalCode)(branch?.postal_code);
            if (!fiscal?.rfc || !fiscal.fiscal_regime)
                throw new common_1.BadRequestException('A la razón social que factura le falta RFC o régimen.');
            if (!lugarExpedicion)
                throw new common_1.BadRequestException('La sucursal no tiene código postal.');
            const receptor = {
                rfc: customer.fiscal_rfc?.trim().toUpperCase() ?? '',
                nombre: customer.fiscal_razon_social?.trim().toUpperCase() ?? '',
                domicilioFiscal: (0, advance_cfdi_util_1.fiveDigitPostalCode)(customer.fiscal_postal_code),
                regimenFiscal: dto.regimen_fiscal || customer.fiscal_regimen || '',
                usoCfdi: dto.uso_cfdi,
            };
            const missing = [
                !receptor.rfc && 'RFC',
                !receptor.nombre && 'razón social',
                !receptor.domicilioFiscal && 'código postal fiscal',
                !receptor.regimenFiscal && 'régimen fiscal',
            ].filter(Boolean);
            if (missing.length)
                throw new common_1.BadRequestException(`Al cliente le falta: ${missing.join(', ')}.`);
            if (dto.metodo_pago === 'PUE' && (!dto.forma_pago || dto.forma_pago === '99')) {
                throw new common_1.BadRequestException('Indica con qué se paga.');
            }
            const serie = 'REM';
            const xml = (0, self_invoice_cfdi_xml_util_1.buildSelfInvoiceCfdiXml)({
                serie,
                folio: first.folio,
                fecha: (0, self_invoice_cfdi_xml_util_1.formatCfdiFecha)(new Date()),
                formaPago: dto.metodo_pago === 'PPD' ? '99' : dto.forma_pago,
                metodoPago: dto.metodo_pago,
                lugarExpedicion,
                currency: 'MXN',
                emisor: { rfc: fiscal.rfc, nombre: fiscal.razon_social.trim().toUpperCase(), regimenFiscal: fiscal.fiscal_regime },
                receptor,
                lines: orders.flatMap((order) => remissionLines(order, (0, fiscal_tax_policy_util_1.isFiscalFlagOn)(fiscal.iva_enabled, true), (0, fiscal_tax_policy_util_1.isFiscalFlagOn)(fiscal.ieps_enabled, true))),
            });
            const total = Number((0, global_invoice_util_1.readXmlAttr)(xml.replace(/SubTotal="[^"]*"/, ''), 'Total')) || 0;
            const expected = round(orders.reduce((sum, order) => sum + Number(order.total), 0));
            if (Math.abs(total - expected) > Math.max(1, orders.length * 0.1)) {
                throw new common_1.BadRequestException(`La suma de las remisiones ($${expected.toFixed(2)}) no coincide con la factura ($${total.toFixed(2)}). Revisa los productos.`);
            }
            const invoice = await this.invoices.stamp(tenantId, userId, {
                fiscal_configuration_id: fiscal.id,
                source_module: 'sales_orders',
                source_id: first.id,
                xml,
                rfc_receptor: receptor.rfc,
                receptor_nombre: receptor.nombre,
                subtotal: Number((0, global_invoice_util_1.readXmlAttr)(xml, 'SubTotal')) || 0,
                total,
                currency: 'MXN',
                series: serie,
                folio: first.folio,
                tipo_comprobante: 'I',
                metadata: {
                    customer_id: customer.id,
                    sales_order_folio: first.folio,
                    grouped_order_ids: orders.map((order) => order.id),
                },
            });
            await this.dataSource.getRepository(electronic_invoice_order_entity_1.ElectronicInvoiceOrder).insert(orders.map((order) => ({
                tenant_id: tenantId,
                electronic_invoice_id: invoice.id,
                sales_order_id: order.id,
                amount: String(order.total),
            })));
            return {
                id: invoice.id,
                sales_order_id: first.id,
                folio: `${serie}-${first.folio}`,
                uuid: invoice.uuid,
                total,
                orders: orders.map((order) => order.folio),
            };
        });
    }
    pay(tenantId, userId, dto) {
        return this.exclusive(tenantId, dto.customer_id, async () => {
            const states = (await this.selected(tenantId, dto.customer_id, dto.order_ids)).filter((state) => state.pending > 0.009);
            const pending = round(states.reduce((sum, state) => sum + state.pending, 0));
            if (!states.length || Math.abs(pending - dto.expected_pending) > 0.01) {
                throw new common_1.BadRequestException('El saldo de las remisiones cambió. Actualiza y revisa antes de cobrar.');
            }
            if (states.some(({ order }) => (order.currency || 'MXN') !== 'MXN')) {
                throw new common_1.BadRequestException('Solo se cobran juntas remisiones en pesos.');
            }
            const amount = round(dto.amount ?? pending);
            if (amount > pending + 0.001)
                throw new common_1.BadRequestException(`El pago pasa del saldo ($${pending.toFixed(2)}).`);
            const reference = dto.reference_number?.trim();
            if (!reference && ['transfer', 'check'].includes(dto.payment_method)) {
                throw new common_1.BadRequestException('Escribe la referencia de la transferencia o el cheque.');
            }
            let left = amount;
            const lines = [];
            const paid = [];
            let failure = null;
            for (const { order, pending: orderPending } of states) {
                const part = round(Math.min(left, orderPending));
                if (part <= 0)
                    break;
                try {
                    const { payment, summary } = await this.salesOrders.createPayment(order.id, {
                        amount: part,
                        payment_date: dto.payment_date,
                        payment_method: dto.payment_method,
                        currency: 'MXN',
                        reference_number: reference,
                        notes: states.length > 1 ? `Pago de ${states.length} remisiones por $${amount.toFixed(2)}` : undefined,
                    }, tenantId, userId);
                    left = round(left - part);
                    paid.push({ folio: order.folio, amount: part });
                    lines.push({
                        salesOrderId: order.id,
                        paymentId: payment.id,
                        amount: part,
                        amountMxn: part,
                        settles: summary.payment_status === 'Pagado',
                    });
                }
                catch (error) {
                    failure = `${order.folio}: ${error instanceof Error ? error.message : 'no se pudo registrar el pago'}`;
                    this.logger.error(`Pago de remisiones: ${failure}`);
                    break;
                }
            }
            if (!paid.length)
                throw new common_1.BadRequestException(failure ?? 'No se registró ningún pago.');
            const complement = await this.stampComplement(tenantId, userId, dto, states[0].order.folio, lines);
            return { amount: round(amount - left), orders: paid, failure, complement };
        });
    }
    async stampComplement(tenantId, userId, dto, folio, lines) {
        try {
            const stamp = new Date().toISOString().slice(2, 16).replace(/\D/g, '');
            const result = await this.complements.stamp(tenantId, userId, `${folio}-${stamp}`, [
                {
                    paymentDate: dto.payment_date.slice(0, 10),
                    paymentMethod: dto.payment_method,
                    reference: dto.reference_number?.trim() || null,
                    currency: 'MXN',
                    exchangeRate: null,
                    lines,
                },
            ]);
            return {
                stamped: result.stamped.length > 0,
                message: result.failed.length ? [...new Set(result.failed.map((item) => item.reason))].join(' ') : null,
            };
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'No se pudo timbrar el complemento de pago';
            this.logger.error(`Complemento de remisiones: ${message}`);
            return { stamped: false, message };
        }
    }
    async selected(tenantId, customerId, orderIds) {
        const states = await this.states(tenantId, orderIds);
        if (states.length !== orderIds.length || states.some(({ order }) => Number(order.customer_id) !== customerId)) {
            throw new common_1.BadRequestException('Una de las remisiones ya no existe o es de otro cliente.');
        }
        const cancelled = states.find(({ order }) => order.general_status === 'Cancelada');
        if (cancelled)
            throw new common_1.BadRequestException(`${cancelled.order.folio} está cancelada.`);
        return states;
    }
    async states(tenantId, ids) {
        if (!ids.length)
            return [];
        const orders = await this.dataSource.getRepository(sales_order_entity_1.SalesOrder).find({
            where: { id: (0, typeorm_1.In)(ids), tenant_id: tenantId },
            relations: {
                fiscal_configuration: true,
                billing_branch: true,
                warehouse: { billing_branch: true },
                line_items: { product: true, product_uom: { uom: true } },
            },
            order: { created_at: 'ASC', folio: 'ASC' },
        });
        const payments = await this.dataSource
            .getRepository(sales_order_payment_entity_1.SalesOrderPayment)
            .find({ where: { tenant_id: tenantId, sales_order_id: (0, typeorm_1.In)(ids) } });
        return Promise.all(orders.map(async (order) => {
            const vigentes = await this.invoices.findVigenteBySource(tenantId, 'sales_orders', order.id);
            const summary = this.salesOrders.buildPaymentSummary(order, payments.filter((payment) => payment.sales_order_id === order.id), (0, credit_note_util_1.sumVigenteCommercialCreditNotes)(vigentes.filter((invoice) => invoice.source_id === order.id)));
            return {
                order,
                invoice: vigentes.find((invoice) => (invoice.tipo_comprobante || 'I') === 'I' && invoice.invoice_role !== 'advance') ?? null,
                paid: round(summary.amount_paid),
                pending: order.payment_status === 'Pagado' ? 0 : round(summary.amount_pending),
                toWeigh: (order.line_items ?? []).some((line) => !(Number(line.quantity) > 0)),
            };
        }));
    }
    isPpd(xml) {
        return /MetodoPago="PPD"/.test(xml ?? '');
    }
    async customer(tenantId, id) {
        const customer = await this.dataSource.getRepository(customer_entity_1.Customer).findOne({ where: { id, tenant_id: tenantId } });
        if (!customer)
            throw new common_1.NotFoundException('Cliente no encontrado');
        return customer;
    }
    async assertEnabled(tenantId) {
        const rules = await this.settings.getRules(tenantId);
        if (!rules.remissions)
            throw new common_1.ForbiddenException('Las remisiones no están activas en esta organización.');
    }
    async exclusive(tenantId, customerId, action) {
        await this.assertEnabled(tenantId);
        const runner = this.dataSource.createQueryRunner();
        const key = `remissions:${customerId}`;
        try {
            const [row] = await runner.query('SELECT GET_LOCK(?, 0) AS free', [key]);
            if (Number(row?.free) !== 1) {
                throw new common_1.BadRequestException('Ya se está procesando un movimiento de este cliente. Espera un momento.');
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
exports.RemissionService = RemissionService;
exports.RemissionService = RemissionService = RemissionService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        sales_order_service_1.SalesOrderService,
        electronic_invoice_service_1.ElectronicInvoiceService,
        payment_complement_service_1.PaymentComplementService,
        sales_order_creation_settings_service_1.SalesOrderCreationSettingsService])
], RemissionService);
function remissionLines(order, ivaOn, iepsOn) {
    const lines = (order.line_items ?? []).filter((line) => Number(line.quantity) > 0);
    const gross = lines.reduce((sum, line) => sum + Number(line.quantity) * Number(line.unit_price), 0);
    const discount = Number(order.global_discount_amount) || 0;
    return lines.map((line) => {
        const price = Number(line.unit_price) || 0;
        const share = gross > 0 ? (price / gross) * discount : 0;
        return {
            identifier: order.folio,
            description: line.custom_description?.trim() || line.product?.invoice_description?.trim() || line.product?.name || 'PRODUCTO',
            quantity: Number(line.quantity),
            unitPrice: price,
            discountUnit: (Number(line.discount_unit) || 0) + share,
            ivaPercentage: ivaOn ? Number(line.iva_percentage) || 0 : 0,
            iepsPercentage: iepsOn ? Number(line.ieps_percentage) || 0 : 0,
            satClave: line.product?.sat_clave,
            uomName: line.product_uom?.uom?.name,
        };
    });
}
//# sourceMappingURL=remission.service.js.map