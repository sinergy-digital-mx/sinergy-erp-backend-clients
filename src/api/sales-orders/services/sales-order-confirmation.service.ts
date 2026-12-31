import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer, CustomerOrderConfirmation } from '../../../entities/customers/customer.entity';
import { ElectronicInvoice } from '../../../entities/electronic-invoicing/electronic-invoice.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { ElectronicInvoicePdfService } from '../../electronic-invoicing/services/electronic-invoice-pdf.service';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import { WhatsappMessageService } from '../../whatsapp/services/whatsapp-message.service';
import { WhatsappSessionService } from '../../whatsapp/services/whatsapp-session.service';
import { SendOrderConfirmationDto } from '../dto/send-order-confirmation.dto';
import { DocumentLanguage } from '../../../common/enums/document-language.enum';
import {
  buildOrderConfirmationCaption,
  buildOrderConfirmationEmail,
  buildOrderConfirmationSubject,
  buildOrderConfirmationSvg,
  CONFIRMATION_DOCUMENT_LABEL,
  OrderConfirmationCard,
  OrderConfirmationDocument,
} from '../utils/order-confirmation.util';
import { renderWhatsappCard } from '../utils/invoice-whatsapp-image.util';
import { REMISSION_PDF_LABELS } from './remission.service';
import { SalesOrderCreationSettingsService } from './sales-order-creation-settings.service';
import { SalesOrderInvoiceEmailService } from './sales-order-invoice-email.service';
import { SalesOrderPdfService } from './sales-order-pdf.service';
import { SalesOrderService } from './sales-order.service';

const REFERENCE = 'sales_order_confirmation';

export interface ChannelResult {
  sent: boolean;
  to: string;
  message?: string;
}

/** Confirmación de la orden al cliente: foto con el folio y su documento, por WhatsApp, correo o ambos. */
@Injectable()
export class SalesOrderConfirmationService {
  private readonly logger = new Logger(SalesOrderConfirmationService.name);

  constructor(
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    private readonly salesOrders: SalesOrderService,
    private readonly orderPdf: SalesOrderPdfService,
    private readonly invoices: ElectronicInvoiceService,
    private readonly invoicePdf: ElectronicInvoicePdfService,
    private readonly mail: SalesOrderInvoiceEmailService,
    private readonly whatsapp: WhatsappMessageService,
    private readonly sessions: WhatsappSessionService,
    private readonly settings: SalesOrderCreationSettingsService,
  ) {}

  /** Destino guardado del cliente (o sus datos de contacto) y documentos que se pueden adjuntar. */
  async compose(orderId: string, tenantId: string) {
    const { order, customer, invoice, documents } = await this.context(orderId, tenantId);
    const saved = customer.order_confirmation;
    const last = await this.customerRepo.manager.query(
      `SELECT to_phone, status, created_at FROM whatsapp_messages
        WHERE tenant_id = ? AND reference_type = ? AND reference_id = ?
        ORDER BY created_at DESC LIMIT 1`,
      [tenantId, REFERENCE, orderId],
    );
    return {
      folio: order.folio,
      customer_name: this.customerName(customer),
      configured: !!saved,
      whatsapp: saved ? !!saved.whatsapp : true,
      phone: saved?.phone || this.mail.customerWhatsappPhone(customer),
      group: saved?.group_id ? { id: saved.group_id, name: saved.group_name ?? '' } : null,
      send_email: saved ? !!saved.send_email : false,
      email: saved?.email || this.mail.resolveCustomerEmail(customer),
      documents: documents.map((key) => ({
        key,
        label:
          key === 'invoice'
            ? `Factura ${this.invoiceFolio(invoice!)}`
            : CONFIRMATION_DOCUMENT_LABEL[key],
      })),
      last_sent: last[0] ?? null,
    };
  }

  async groups(tenantId: string): Promise<{ data: { id: string; name: string }[] }> {
    const { data } = await this.sessions.listGroups(tenantId);
    return { data: data.map((group) => ({ id: group.id, name: group.name })) };
  }

  /** Cada canal se intenta por separado: si uno falla, el otro sí sale. */
  async send(orderId: string, dto: SendOrderConfirmationDto, tenantId: string, userId: string) {
    if (!(await this.settings.getRules(tenantId)).confirm_to_customer) {
      throw new ForbiddenException('La confirmación al cliente no está activa en esta organización.');
    }
    const phone = dto.whatsapp?.phone?.trim();
    const groupId = dto.whatsapp?.group_id?.trim();
    if (dto.whatsapp && !phone && !groupId) throw new BadRequestException('Indica el teléfono o el grupo de WhatsApp');
    if (!dto.whatsapp && !dto.email) throw new BadRequestException('Elige WhatsApp, correo o ambos');

    const { order, customer, invoice, documents } = await this.context(orderId, tenantId);
    const document = dto.document ?? documents[0];
    if (!documents.includes(document)) {
      throw new BadRequestException(`Esta orden no tiene ${CONFIRMATION_DOCUMENT_LABEL[document].toLowerCase()} para enviar`);
    }
    const card = this.card(order, customer, document, invoice);
    const image = renderWhatsappCard(buildOrderConfirmationSvg(card));
    const pdf = await this.pdf(order, document, invoice, tenantId);

    const result: { whatsapp?: ChannelResult; email?: ChannelResult } = {};
    if (dto.whatsapp) {
      const to = groupId ? dto.whatsapp.group_name || 'grupo' : phone!;
      result.whatsapp = await this.attempt(to, async () => {
        const destination = groupId ? { group_id: groupId } : { phone };
        const base = { ...destination, reference_type: REFERENCE, reference_id: order.id };
        const caption = buildOrderConfirmationCaption(card);
        if (image) {
          await this.whatsapp.sendBuffer(tenantId, userId, {
            ...base,
            data: image,
            file_name: `${order.folio}.png`,
            mimetype: 'image/png',
            caption,
          });
        }
        await this.whatsapp.sendBuffer(tenantId, userId, {
          ...base,
          data: pdf.buffer,
          file_name: pdf.fileName,
          mimetype: 'application/pdf',
          caption: image ? null : caption,
        });
      });
    }
    if (dto.email) {
      const to = dto.email.to.trim();
      result.email = await this.attempt(to, () =>
        this.mail.sendViaResend(tenantId, {
          toEmail: to,
          cc: [],
          subject: buildOrderConfirmationSubject(card),
          html: buildOrderConfirmationEmail(card, !!image),
          attachments: [
            { filename: pdf.fileName, content: pdf.buffer.toString('base64') },
            ...(image
              ? [{ filename: 'pedido.png', content: image.toString('base64'), content_id: 'confirmacion' }]
              : []),
          ],
        }),
      );
    }

    if (dto.remember !== false && (result.whatsapp?.sent || result.email?.sent)) {
      const saved: CustomerOrderConfirmation = {
        whatsapp: !!dto.whatsapp,
        phone: phone || customer.order_confirmation?.phone || null,
        group_id: groupId || null,
        group_name: groupId ? dto.whatsapp?.group_name ?? null : null,
        send_email: !!dto.email,
        email: dto.email?.to.trim() || customer.order_confirmation?.email || null,
      };
      await this.customerRepo.update({ id: customer.id, tenant_id: tenantId }, { order_confirmation: saved as any });
    }
    return result;
  }

  private async attempt(to: string, action: () => Promise<unknown>): Promise<ChannelResult> {
    try {
      await action();
      return { sent: true, to };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo enviar';
      this.logger.warn(`Confirmación a cliente: ${message}`);
      return { sent: false, to, message };
    }
  }

  private async context(orderId: string, tenantId: string) {
    const order = await this.salesOrders.loadOrderForPdf(orderId, tenantId);
    if (!order) throw new NotFoundException('Orden de venta no encontrada');
    const customer = await this.customerRepo.findOne({ where: { id: order.customer_id, tenant_id: tenantId } });
    if (!customer) throw new BadRequestException('La orden no tiene cliente');
    const rules = await this.settings.getRules(tenantId);
    const invoice = await this.stampedInvoice(orderId, tenantId);
    const documents: OrderConfirmationDocument[] = [
      ...(invoice ? (['invoice'] as const) : []),
      ...(rules.remissions && customer.uses_remissions ? (['remission'] as const) : []),
      'order',
      ...(rules.remissions && !customer.uses_remissions ? (['remission'] as const) : []),
    ];
    return { order, customer, invoice, documents };
  }

  /** Factura vigente de la orden: propia o la que agrupa varias remisiones. */
  private async stampedInvoice(orderId: string, tenantId: string): Promise<ElectronicInvoice | null> {
    const vigentes = await this.invoices.findVigenteBySource(tenantId, 'sales_orders', orderId);
    return (
      vigentes.find((invoice) => (invoice.tipo_comprobante || 'I') === 'I' && invoice.invoice_role !== 'advance') ?? null
    );
  }

  private async pdf(
    order: SalesOrder,
    document: OrderConfirmationDocument,
    invoice: ElectronicInvoice | null,
    tenantId: string,
  ): Promise<{ buffer: Buffer; fileName: string }> {
    if (document === 'invoice' && invoice) {
      await this.invoices.getPdfDownload(invoice.id, tenantId);
      return this.invoicePdf.getPdfBuffer(await this.invoices.findOne(invoice.id, tenantId));
    }
    const buffer = await this.orderPdf.generatePdf(
      order,
      DocumentLanguage.ES,
      {
        ...(document === 'remission' ? REMISSION_PDF_LABELS : { title: 'PEDIDO', subtitle: 'Confirmación de pedido' }),
        customerCopy: true,
      },
    );
    return { buffer, fileName: `${document === 'remission' ? 'Remision' : 'Pedido'}-${order.folio}.pdf` };
  }

  private card(
    order: SalesOrder,
    customer: Customer,
    document: OrderConfirmationDocument,
    invoice: ElectronicInvoice | null,
  ): OrderConfirmationCard {
    return {
      folio: order.folio,
      customerName: this.customerName(customer),
      issuerName: order.fiscal_configuration?.razon_social?.trim() || order.fiscal_razon_social || '',
      deliveryLabel: deliveryLabel(order.expected_delivery_date, order.expected_delivery_time),
      lines: (order.line_items ?? []).map((line: any) => ({
        name: line.custom_description || line.product?.name || 'Producto',
        quantity:
          Number(line.quantity) > 0
            ? `${Number(line.quantity)} ${line.product_uom?.uom?.name ?? line.base_uom?.name ?? ''}`.trim()
            : 'Por pesar',
      })),
      document,
      documentFolio: invoice ? this.invoiceFolio(invoice) : null,
    };
  }

  private invoiceFolio(invoice: ElectronicInvoice): string {
    return [invoice.series, invoice.folio].filter(Boolean).join('-');
  }

  private customerName(customer: Customer): string {
    return (
      customer.company_name?.trim() ||
      [customer.name, customer.lastname].filter(Boolean).join(' ').trim() ||
      'cliente'
    );
  }
}

const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

/** Fecha como la diría una persona (sin pasar por zona horaria): «jueves 24 de diciembre, aproximadamente a las 10:00 AM». */
export function deliveryLabel(date: Date | string | null, time: string | null): string {
  if (!date) return '';
  const iso = date instanceof Date ? date.toISOString().slice(0, 10) : String(date).slice(0, 10);
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return '';
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  const label = `${weekday} ${day} de ${MONTHS[month - 1]}`;
  const [hour, minute] = String(time ?? '').split(':').map(Number);
  if (!time || Number.isNaN(hour)) return label;
  return `${label}, aproximadamente a ${hour % 12 === 1 ? 'la' : 'las'} ${hour % 12 || 12}:${String(minute || 0).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}
