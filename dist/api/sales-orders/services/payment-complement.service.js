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
exports.PaymentComplementService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const electronic_invoice_entity_1 = require("../../../entities/electronic-invoicing/electronic-invoice.entity");
const sales_order_entity_1 = require("../../../entities/sales-orders/sales-order.entity");
const electronic_invoice_service_1 = require("../../electronic-invoicing/services/electronic-invoice.service");
const finkok_provider_configuration_service_1 = require("../../electronic-invoicing/services/finkok-provider-configuration.service");
const cfdi_xml_parser_1 = require("../../electronic-invoicing/utils/cfdi-xml.parser");
const payment_cfdi_util_1 = require("../../electronic-invoicing/utils/payment-cfdi.util");
const grouped_invoice_util_1 = require("../../electronic-invoicing/utils/grouped-invoice.util");
const payment_complement_amounts_util_1 = require("../utils/payment-complement-amounts.util");
const credit_note_util_1 = require("../utils/credit-note.util");
const sales_order_currency_util_1 = require("../utils/sales-order-currency.util");
let PaymentComplementService = class PaymentComplementService {
    invoiceRepo;
    orderRepo;
    invoices;
    finkokConfig;
    constructor(invoiceRepo, orderRepo, invoices, finkokConfig) {
        this.invoiceRepo = invoiceRepo;
        this.orderRepo = orderRepo;
        this.invoices = invoices;
        this.finkokConfig = finkokConfig;
    }
    async findForOrder(tenantId, salesOrderId) {
        return this.invoiceRepo
            .createQueryBuilder('invoice')
            .where('invoice.tenant_id = :tenantId', { tenantId })
            .andWhere("invoice.tipo_comprobante = 'P'")
            .andWhere("JSON_CONTAINS(JSON_EXTRACT(invoice.metadata, '$.documents'), JSON_OBJECT('sales_order_id', :salesOrderId))", { salesOrderId })
            .orderBy('invoice.created_at', 'DESC')
            .getMany();
    }
    findForInvoice(tenantId, invoiceId, uuid) {
        return this.invoiceRepo
            .createQueryBuilder('invoice')
            .where('invoice.tenant_id = :tenantId', { tenantId })
            .andWhere(`(invoice.related_invoice_id = :invoiceId OR (invoice.tipo_comprobante = 'P'
          AND JSON_CONTAINS(JSON_EXTRACT(invoice.metadata, '$.documents'), JSON_OBJECT('uuid', :uuid))))`, { invoiceId, uuid })
            .getMany();
    }
    documentsOf(invoice) {
        const documents = invoice.metadata?.documents;
        return Array.isArray(documents) ? documents : [];
    }
    async stamp(tenantId, userId, folio, payments, metadata = {}) {
        const result = { stamped: [], notNeeded: [], failed: [] };
        const orderIds = [...new Set(payments.flatMap((payment) => payment.lines.map((line) => line.salesOrderId)))];
        const orders = await this.orderRepo.find({ where: { id: (0, typeorm_2.In)(orderIds), tenant_id: tenantId } });
        const payable = new Map();
        let environment = null;
        const shared = new Map();
        for (const order of orders) {
            const candidate = await this.payableInvoice(order);
            if ('invoice' in candidate) {
                environment ??= (await this.finkokConfig.getCredentials(tenantId)).environment;
                const own = candidate.invoice.metadata?.finkok_environment;
                if (own && own !== environment) {
                    result.failed.push({
                        salesOrderId: order.id,
                        reason: `${order.folio}: la factura es de otro ambiente de timbrado (${own === 'demo' ? 'pruebas' : 'producción'}).`,
                    });
                    continue;
                }
                const row = shared.get(candidate.invoice.id) ?? candidate;
                shared.set(candidate.invoice.id, row);
                payable.set(order.id, row);
            }
            else {
                result[candidate.needed ? 'failed' : 'notNeeded'].push({
                    salesOrderId: order.id,
                    reason: `${order.folio}: ${candidate.reason}`,
                });
            }
        }
        const receivers = new Map();
        for (const [orderId, row] of payable) {
            const receiver = row.cfdi.receptor;
            const key = [receiver.rfc, receiver.nombre, receiver.regimenFiscalReceptor, receiver.domicilioFiscalReceptor].join('|');
            receivers.set(key, [...(receivers.get(key) ?? []), orderId]);
        }
        let sequence = 0;
        for (const ids of receivers.values()) {
            sequence += 1;
            try {
                const stamped = await this.stampReceiver(tenantId, userId, sequence === 1 ? folio : `${folio}-${sequence}`, payments, new Map(ids.map((id) => [id, payable.get(id)])), metadata);
                if (stamped)
                    result.stamped.push(stamped);
            }
            catch (error) {
                const reason = error instanceof Error ? error.message : 'No se pudo timbrar el complemento de pago';
                result.failed.push(...ids.map((salesOrderId) => ({ salesOrderId, reason })));
            }
        }
        return result;
    }
    async stampReceiver(tenantId, userId, folio, payments, payable, metadata) {
        const documents = [];
        const cfdiPayments = [];
        for (const payment of payments) {
            const formaPago = (0, payment_cfdi_util_1.formaPagoFromSalesMethod)(payment.paymentMethod);
            if (!formaPago) {
                throw new common_1.BadRequestException('Cada pago debe ser efectivo, cheque, transferencia o tarjeta.');
            }
            const paidDocuments = [];
            const byInvoice = new Map();
            for (const line of payment.lines) {
                const row = payable.get(line.salesOrderId);
                if (row)
                    byInvoice.set(row, [...(byInvoice.get(row) ?? []), line]);
            }
            for (const [row, lines] of byInvoice) {
                const previous = row.balance;
                const covered = [];
                for (const line of lines) {
                    if (row.balance <= 0)
                        break;
                    const paid = (0, payment_complement_amounts_util_1.resolvePaidInInvoice)({
                        amount: line.amount,
                        amountMxn: line.amountMxn,
                        paymentCurrency: payment.currency,
                        invoiceCurrency: row.currency,
                        invoiceExchangeRate: row.exchangeRate,
                        invoiceBalance: row.balance,
                        settles: line.settles,
                    });
                    if (paid <= 0)
                        continue;
                    covered.push({ line, paid });
                    row.balance = Math.round((row.balance - paid) * 100) / 100;
                }
                if (!covered.length)
                    continue;
                if (covered.length > 1 && row.balance > 0 && row.balance <= 0.05 * covered.length && lines.every((line) => line.settles)) {
                    const last = covered[covered.length - 1];
                    last.paid = Math.round((last.paid + row.balance) * 100) / 100;
                    row.balance = 0;
                }
                const paid = Math.round((previous - row.balance) * 100) / 100;
                const taxes = (0, payment_cfdi_util_1.taxesFromIncomeCfdi)(row.cfdi);
                row.installments += 1;
                paidDocuments.push({
                    uuid: row.uuid,
                    serie: row.cfdi.serie,
                    folio: row.cfdi.folio,
                    moneda: row.currency,
                    total: row.total,
                    fecha: row.cfdi.fecha,
                    parcialidad: row.installments,
                    saldoAnterior: previous,
                    pagado: paid,
                    pagadoEnMonedaPago: Math.round(covered.reduce((sum, item) => sum + item.line.amount, 0) * 100) / 100,
                    taxes: taxes.taxes,
                    objetoImp: taxes.objetoImp,
                });
                let before = previous;
                for (const item of covered) {
                    const balance = Math.round((before - item.paid) * 100) / 100;
                    documents.push({
                        sales_order_id: item.line.salesOrderId,
                        payment_id: item.line.paymentId,
                        invoice_id: row.invoice.id,
                        uuid: row.uuid,
                        installment: row.installments,
                        previous_balance: before,
                        paid: item.paid,
                        balance,
                        currency: row.currency,
                    });
                    before = balance;
                }
            }
            if (paidDocuments.length) {
                cfdiPayments.push({
                    paymentDate: payment.paymentDate,
                    formaPago,
                    reference: payment.reference,
                    currency: payment.currency,
                    exchangeRate: payment.exchangeRate,
                    documents: paidDocuments,
                });
            }
        }
        if (!documents.length)
            return null;
        const first = payable.get(documents[0].sales_order_id);
        const { emisor, receptor, lugarExpedicion } = first.cfdi;
        const built = (0, payment_cfdi_util_1.buildPaymentsComplementXml)({
            series: 'CP',
            folio,
            fecha: (0, payment_cfdi_util_1.paymentComplementFecha)(),
            lugarExpedicion,
            emisor: { rfc: emisor.rfc, nombre: emisor.nombre, regimen: emisor.regimenFiscal },
            receptor: {
                rfc: receptor.rfc,
                nombre: receptor.nombre,
                regimen: receptor.regimenFiscalReceptor,
                postalCode: receptor.domicilioFiscalReceptor,
            },
            payments: cfdiPayments,
        });
        const invoice = await this.invoices.stamp(tenantId, userId, {
            fiscal_configuration_id: first.invoice.fiscal_configuration_id,
            source_module: 'sales_orders',
            source_id: documents[0].sales_order_id,
            xml: built.xml,
            rfc_receptor: receptor.rfc,
            receptor_nombre: receptor.nombre,
            subtotal: 0,
            total: 0,
            series: 'CP',
            folio,
            tipo_comprobante: 'P',
            currency: 'XXX',
            metadata: {
                ...metadata,
                kind: 'payment_complement',
                related_invoice_id: documents[0].invoice_id,
                related_uuid: documents[0].uuid,
                monto_total_pagos: built.amountMxn,
                documents,
            },
        });
        return { invoice, documents };
    }
    async payableInvoice(order) {
        const own = await this.invoices.findBySource(order.tenant_id, 'sales_orders', order.id);
        const incomes = own
            .filter((invoice) => this.invoices.isCfdiVigente(invoice) &&
            (invoice.tipo_comprobante || 'I') === 'I' &&
            invoice.invoice_role !== 'advance')
            .sort((a, b) => Number(b.total) - Number(a.total));
        if (!incomes.length)
            return { needed: false, reason: 'sin factura.' };
        const ppd = incomes.find((invoice) => (0, sales_order_currency_util_1.readCfdiAttribute)(invoice.xml_stamped ?? '', 'MetodoPago').toUpperCase() === 'PPD');
        if (!ppd?.xml_stamped) {
            return incomes.some((invoice) => !invoice.xml_stamped)
                ? { needed: true, reason: 'la factura no tiene XML timbrado.' }
                : { needed: false, reason: 'factura PUE, no lleva complemento.' };
        }
        if (/<(?:[\w.-]+:)?Retencion\b/i.test(ppd.xml_stamped)) {
            return { needed: true, reason: 'la factura tiene retenciones; su complemento se hace aparte.' };
        }
        const cfdi = (0, cfdi_xml_parser_1.parseCfdiXmlForPdf)(ppd.xml_stamped);
        const uuid = (cfdi.timbre.uuid || ppd.uuid || '').toUpperCase();
        if (!uuid || !cfdi.receptor.domicilioFiscalReceptor || !cfdi.receptor.regimenFiscalReceptor) {
            return { needed: true, reason: 'a la factura le faltan datos fiscales.' };
        }
        if (cfdi.moneda !== 'MXN' && cfdi.moneda !== 'USD') {
            return { needed: true, reason: `la factura está en ${cfdi.moneda}.` };
        }
        const shared = await this.findForOrder(order.tenant_id, order.id);
        const grouped = (0, grouped_invoice_util_1.groupedOrderIds)(ppd).length > 0;
        const group = grouped ? await this.findForInvoice(order.tenant_id, ppd.id, uuid) : [];
        const complements = [...new Map([...own, ...shared, ...group].map((invoice) => [invoice.id, invoice])).values()].filter((invoice) => invoice.tipo_comprobante === 'P' && this.invoices.isCfdiVigente(invoice));
        let paid = 0;
        let installments = 0;
        for (const complement of complements) {
            const documents = this.documentsOf(complement);
            if (documents.length) {
                const matching = documents.filter((item) => item.uuid === uuid);
                paid += matching.reduce((sum, document) => sum + (Number(document.paid) || 0), 0);
                installments += new Set(matching.map((document) => document.installment)).size;
            }
            else if (String(complement.metadata?.related_uuid ?? '').toUpperCase() === uuid) {
                paid += Number(complement.metadata?.monto_total_pagos) || 0;
                installments += 1;
            }
        }
        const total = Number(cfdi.total) || Number(ppd.total) || 0;
        const credited = (0, credit_note_util_1.sumVigenteCommercialCreditNotes)([...new Map([...own, ...group].map((invoice) => [invoice.id, invoice])).values()], ppd.id);
        const balance = Math.max(Math.round((total - credited - paid) * 100) / 100, 0);
        if (balance <= 0)
            return { needed: false, reason: 'la factura ya tiene su complemento completo.' };
        return {
            invoice: ppd,
            cfdi,
            uuid,
            currency: cfdi.moneda,
            total,
            balance,
            installments,
            exchangeRate: (0, payment_complement_amounts_util_1.usdRateOf)((0, sales_order_currency_util_1.readCfdiAttribute)(ppd.xml_stamped, 'TipoCambio')) ?? (0, payment_complement_amounts_util_1.usdRateOf)(order.exchange_rate),
        };
    }
};
exports.PaymentComplementService = PaymentComplementService;
exports.PaymentComplementService = PaymentComplementService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(electronic_invoice_entity_1.ElectronicInvoice)),
    __param(1, (0, typeorm_1.InjectRepository)(sales_order_entity_1.SalesOrder)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        electronic_invoice_service_1.ElectronicInvoiceService,
        finkok_provider_configuration_service_1.FinkokProviderConfigurationService])
], PaymentComplementService);
//# sourceMappingURL=payment-complement.service.js.map