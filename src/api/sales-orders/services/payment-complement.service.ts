import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ElectronicInvoice } from '../../../entities/electronic-invoicing/electronic-invoice.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import { FinkokProviderConfigurationService } from '../../electronic-invoicing/services/finkok-provider-configuration.service';
import { ParsedCfdi, parseCfdiXmlForPdf } from '../../electronic-invoicing/utils/cfdi-xml.parser';
import {
  DocumentsPayment,
  buildPaymentsComplementXml,
  formaPagoFromSalesMethod,
  paymentComplementFecha,
  taxesFromIncomeCfdi,
} from '../../electronic-invoicing/utils/payment-cfdi.util';
import { groupedOrderIds } from '../../electronic-invoicing/utils/grouped-invoice.util';
import { resolvePaidInInvoice, usdRateOf } from '../utils/payment-complement-amounts.util';
import { sumVigenteCommercialCreditNotes } from '../utils/credit-note.util';
import { readCfdiAttribute } from '../utils/sales-order-currency.util';

/** Parte de un pago que se aplicó a una orden. */
export interface ComplementPaymentLine {
  salesOrderId: string;
  paymentId: string;
  /** En la moneda del pago. */
  amount: number;
  amountMxn: number;
  /** La orden quedó sin saldo con este pago. */
  settles: boolean;
}

export interface ComplementPayment {
  paymentDate: string;
  paymentMethod: string;
  reference: string | null;
  currency: 'MXN' | 'USD';
  exchangeRate: number | null;
  lines: ComplementPaymentLine[];
}

/** Factura abonada, guardada en `metadata.documents` del CEP. */
export interface ComplementDocument {
  sales_order_id: string;
  payment_id: string;
  invoice_id: string;
  uuid: string;
  installment: number;
  previous_balance: number;
  paid: number;
  balance: number;
  currency: 'MXN' | 'USD';
}

export interface ComplementResult {
  stamped: Array<{ invoice: ElectronicInvoice; documents: ComplementDocument[] }>;
  /** Órdenes que no llevan complemento (sin factura, PUE…). No es un error. */
  notNeeded: Array<{ salesOrderId: string; reason: string }>;
  /** Órdenes que sí lo llevan pero no se pudo. */
  failed: Array<{ salesOrderId: string; reason: string }>;
}

interface PayableInvoice {
  invoice: ElectronicInvoice;
  cfdi: ParsedCfdi;
  uuid: string;
  currency: 'MXN' | 'USD';
  total: number;
  balance: number;
  installments: number;
  exchangeRate: number | null;
}

/**
 * Complemento de pago (CEP) de pagos a crédito: un pago puede cubrir varias facturas y cada factura
 * puede pagarse en parcialidades. Un CEP por receptor.
 */
@Injectable()
export class PaymentComplementService {
  constructor(
    @InjectRepository(ElectronicInvoice)
    private readonly invoiceRepo: Repository<ElectronicInvoice>,
    @InjectRepository(SalesOrder)
    private readonly orderRepo: Repository<SalesOrder>,
    private readonly invoices: ElectronicInvoiceService,
    private readonly finkokConfig: FinkokProviderConfigurationService,
  ) {}

  /** CEP que cubren la orden junto con otras (guardan sus facturas en `metadata.documents`). */
  async findForOrder(tenantId: string, salesOrderId: string): Promise<ElectronicInvoice[]> {
    return this.invoiceRepo
      .createQueryBuilder('invoice')
      .where('invoice.tenant_id = :tenantId', { tenantId })
      .andWhere("invoice.tipo_comprobante = 'P'")
      .andWhere(
        "JSON_CONTAINS(JSON_EXTRACT(invoice.metadata, '$.documents'), JSON_OBJECT('sales_order_id', :salesOrderId))",
        { salesOrderId },
      )
      .orderBy('invoice.created_at', 'DESC')
      .getMany();
  }

  /** Complementos y notas ligados a una factura, sin importar de qué orden salieron. */
  private findForInvoice(tenantId: string, invoiceId: string, uuid: string): Promise<ElectronicInvoice[]> {
    return this.invoiceRepo
      .createQueryBuilder('invoice')
      .where('invoice.tenant_id = :tenantId', { tenantId })
      .andWhere(
        `(invoice.related_invoice_id = :invoiceId OR (invoice.tipo_comprobante = 'P'
          AND JSON_CONTAINS(JSON_EXTRACT(invoice.metadata, '$.documents'), JSON_OBJECT('uuid', :uuid))))`,
        { invoiceId, uuid },
      )
      .getMany();
  }

  documentsOf(invoice: ElectronicInvoice): ComplementDocument[] {
    const documents = invoice.metadata?.documents;
    return Array.isArray(documents) ? (documents as ComplementDocument[]) : [];
  }

  async stamp(
    tenantId: string,
    userId: string,
    folio: string,
    payments: ComplementPayment[],
    metadata: Record<string, unknown> = {},
  ): Promise<ComplementResult> {
    const result: ComplementResult = { stamped: [], notNeeded: [], failed: [] };
    const orderIds = [...new Set(payments.flatMap((payment) => payment.lines.map((line) => line.salesOrderId)))];
    const orders = await this.orderRepo.find({ where: { id: In(orderIds), tenant_id: tenantId } });
    const payable = new Map<string, PayableInvoice>();
    let environment: string | null = null;
    /** Varias órdenes pueden compartir factura: comparten también su saldo. */
    const shared = new Map<string, PayableInvoice>();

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
      } else {
        result[candidate.needed ? 'failed' : 'notNeeded'].push({
          salesOrderId: order.id,
          reason: `${order.folio}: ${candidate.reason}`,
        });
      }
    }

    // Un CEP solo puede tener un receptor.
    const receivers = new Map<string, string[]>();
    for (const [orderId, row] of payable) {
      const receiver = row.cfdi.receptor;
      const key = [receiver.rfc, receiver.nombre, receiver.regimenFiscalReceptor, receiver.domicilioFiscalReceptor].join('|');
      receivers.set(key, [...(receivers.get(key) ?? []), orderId]);
    }

    let sequence = 0;
    for (const ids of receivers.values()) {
      sequence += 1;
      try {
        const stamped = await this.stampReceiver(
          tenantId,
          userId,
          sequence === 1 ? folio : `${folio}-${sequence}`,
          payments,
          new Map(ids.map((id) => [id, payable.get(id)!])),
          metadata,
        );
        if (stamped) result.stamped.push(stamped);
      } catch (error) {
        const reason = error instanceof Error ? error.message : 'No se pudo timbrar el complemento de pago';
        result.failed.push(...ids.map((salesOrderId) => ({ salesOrderId, reason })));
      }
    }
    return result;
  }

  private async stampReceiver(
    tenantId: string,
    userId: string,
    folio: string,
    payments: ComplementPayment[],
    payable: Map<string, PayableInvoice>,
    metadata: Record<string, unknown>,
  ): Promise<{ invoice: ElectronicInvoice; documents: ComplementDocument[] } | null> {
    const documents: ComplementDocument[] = [];
    const cfdiPayments: DocumentsPayment[] = [];

    for (const payment of payments) {
      const formaPago = formaPagoFromSalesMethod(payment.paymentMethod);
      if (!formaPago) {
        throw new BadRequestException('Cada pago debe ser efectivo, cheque, transferencia o tarjeta.');
      }
      const paidDocuments: DocumentsPayment['documents'] = [];
      // Un renglón por factura, aunque el pago cubra varias de sus órdenes.
      const byInvoice = new Map<PayableInvoice, ComplementPaymentLine[]>();
      for (const line of payment.lines) {
        const row = payable.get(line.salesOrderId);
        if (row) byInvoice.set(row, [...(byInvoice.get(row) ?? []), line]);
      }
      for (const [row, lines] of byInvoice) {
        const previous = row.balance;
        const covered: Array<{ line: ComplementPaymentLine; paid: number }> = [];
        for (const line of lines) {
          if (row.balance <= 0) break;
          const paid = resolvePaidInInvoice({
            amount: line.amount,
            amountMxn: line.amountMxn,
            paymentCurrency: payment.currency,
            invoiceCurrency: row.currency,
            invoiceExchangeRate: row.exchangeRate,
            invoiceBalance: row.balance,
            settles: line.settles,
          });
          if (paid <= 0) continue;
          covered.push({ line, paid });
          row.balance = Math.round((row.balance - paid) * 100) / 100;
        }
        if (!covered.length) continue;
        // Centavos de redondeo al sumar varias órdenes: se van con la última.
        if (covered.length > 1 && row.balance > 0 && row.balance <= 0.05 * covered.length && lines.every((line) => line.settles)) {
          const last = covered[covered.length - 1];
          last.paid = Math.round((last.paid + row.balance) * 100) / 100;
          row.balance = 0;
        }
        const paid = Math.round((previous - row.balance) * 100) / 100;
        const taxes = taxesFromIncomeCfdi(row.cfdi);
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
    if (!documents.length) return null;

    const first = payable.get(documents[0].sales_order_id)!;
    const { emisor, receptor, lugarExpedicion } = first.cfdi;
    const built = buildPaymentsComplementXml({
      series: 'CP',
      folio,
      fecha: paymentComplementFecha(),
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

  /** Factura PPD vigente de la orden con lo que le falta por complementar. */
  private async payableInvoice(order: SalesOrder): Promise<PayableInvoice | { needed: boolean; reason: string }> {
    const own = await this.invoices.findBySource(order.tenant_id, 'sales_orders', order.id);
    const incomes = own
      .filter(
        (invoice) =>
          this.invoices.isCfdiVigente(invoice) &&
          (invoice.tipo_comprobante || 'I') === 'I' &&
          invoice.invoice_role !== 'advance',
      )
      .sort((a, b) => Number(b.total) - Number(a.total));
    if (!incomes.length) return { needed: false, reason: 'sin factura.' };

    const ppd = incomes.find((invoice) => readCfdiAttribute(invoice.xml_stamped ?? '', 'MetodoPago').toUpperCase() === 'PPD');
    if (!ppd?.xml_stamped) {
      return incomes.some((invoice) => !invoice.xml_stamped)
        ? { needed: true, reason: 'la factura no tiene XML timbrado.' }
        : { needed: false, reason: 'factura PUE, no lleva complemento.' };
    }
    if (/<(?:[\w.-]+:)?Retencion\b/i.test(ppd.xml_stamped)) {
      return { needed: true, reason: 'la factura tiene retenciones; su complemento se hace aparte.' };
    }

    const cfdi = parseCfdiXmlForPdf(ppd.xml_stamped);
    const uuid = (cfdi.timbre.uuid || ppd.uuid || '').toUpperCase();
    if (!uuid || !cfdi.receptor.domicilioFiscalReceptor || !cfdi.receptor.regimenFiscalReceptor) {
      return { needed: true, reason: 'a la factura le faltan datos fiscales.' };
    }
    if (cfdi.moneda !== 'MXN' && cfdi.moneda !== 'USD') {
      return { needed: true, reason: `la factura está en ${cfdi.moneda}.` };
    }

    const shared = await this.findForOrder(order.tenant_id, order.id);
    const grouped = groupedOrderIds(ppd).length > 0;
    // Factura de varias órdenes: también cuentan los complementos y notas que nacieron en las otras.
    const group = grouped ? await this.findForInvoice(order.tenant_id, ppd.id, uuid) : [];
    const complements = [...new Map([...own, ...shared, ...group].map((invoice) => [invoice.id, invoice])).values()].filter(
      (invoice) => invoice.tipo_comprobante === 'P' && this.invoices.isCfdiVigente(invoice),
    );
    let paid = 0;
    let installments = 0;
    for (const complement of complements) {
      const documents = this.documentsOf(complement);
      if (documents.length) {
        const matching = documents.filter((item) => item.uuid === uuid);
        paid += matching.reduce((sum, document) => sum + (Number(document.paid) || 0), 0);
        installments += new Set(matching.map((document) => document.installment)).size;
      } else if (String(complement.metadata?.related_uuid ?? '').toUpperCase() === uuid) {
        // CEP de una sola orden: siempre liquida la factura.
        paid += Number(complement.metadata?.monto_total_pagos) || 0;
        installments += 1;
      }
    }

    const total = Number(cfdi.total) || Number(ppd.total) || 0;
    const credited = sumVigenteCommercialCreditNotes(
      [...new Map([...own, ...group].map((invoice) => [invoice.id, invoice])).values()],
      ppd.id,
    );
    const balance = Math.max(Math.round((total - credited - paid) * 100) / 100, 0);
    if (balance <= 0) return { needed: false, reason: 'la factura ya tiene su complemento completo.' };
    return {
      invoice: ppd,
      cfdi,
      uuid,
      currency: cfdi.moneda,
      total,
      balance,
      installments,
      exchangeRate: usdRateOf(readCfdiAttribute(ppd.xml_stamped, 'TipoCambio')) ?? usdRateOf(order.exchange_rate),
    };
  }
}
