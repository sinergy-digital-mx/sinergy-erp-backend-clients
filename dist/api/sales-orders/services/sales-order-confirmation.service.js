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
var SalesOrderConfirmationService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalesOrderConfirmationService = void 0;
exports.deliveryLabel = deliveryLabel;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const customer_entity_1 = require("../../../entities/customers/customer.entity");
const electronic_invoice_pdf_service_1 = require("../../electronic-invoicing/services/electronic-invoice-pdf.service");
const electronic_invoice_service_1 = require("../../electronic-invoicing/services/electronic-invoice.service");
const whatsapp_message_service_1 = require("../../whatsapp/services/whatsapp-message.service");
const whatsapp_session_service_1 = require("../../whatsapp/services/whatsapp-session.service");
const document_language_enum_1 = require("../../../common/enums/document-language.enum");
const order_confirmation_util_1 = require("../utils/order-confirmation.util");
const invoice_whatsapp_image_util_1 = require("../utils/invoice-whatsapp-image.util");
const remission_service_1 = require("./remission.service");
const sales_order_creation_settings_service_1 = require("./sales-order-creation-settings.service");
const sales_order_invoice_email_service_1 = require("./sales-order-invoice-email.service");
const sales_order_pdf_service_1 = require("./sales-order-pdf.service");
const sales_order_service_1 = require("./sales-order.service");
const REFERENCE = 'sales_order_confirmation';
let SalesOrderConfirmationService = SalesOrderConfirmationService_1 = class SalesOrderConfirmationService {
    customerRepo;
    salesOrders;
    orderPdf;
    invoices;
    invoicePdf;
    mail;
    whatsapp;
    sessions;
    settings;
    logger = new common_1.Logger(SalesOrderConfirmationService_1.name);
    constructor(customerRepo, salesOrders, orderPdf, invoices, invoicePdf, mail, whatsapp, sessions, settings) {
        this.customerRepo = customerRepo;
        this.salesOrders = salesOrders;
        this.orderPdf = orderPdf;
        this.invoices = invoices;
        this.invoicePdf = invoicePdf;
        this.mail = mail;
        this.whatsapp = whatsapp;
        this.sessions = sessions;
        this.settings = settings;
    }
    async compose(orderId, tenantId) {
        const { order, customer, invoice, documents } = await this.context(orderId, tenantId);
        const saved = customer.order_confirmation;
        const last = await this.customerRepo.manager.query(`SELECT to_phone, status, created_at FROM whatsapp_messages
        WHERE tenant_id = ? AND reference_type = ? AND reference_id = ?
        ORDER BY created_at DESC LIMIT 1`, [tenantId, REFERENCE, orderId]);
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
                label: key === 'invoice'
                    ? `Factura ${this.invoiceFolio(invoice)}`
                    : order_confirmation_util_1.CONFIRMATION_DOCUMENT_LABEL[key],
            })),
            last_sent: last[0] ?? null,
        };
    }
    async groups(tenantId) {
        const { data } = await this.sessions.listGroups(tenantId);
        return { data: data.map((group) => ({ id: group.id, name: group.name })) };
    }
    async send(orderId, dto, tenantId, userId) {
        if (!(await this.settings.getRules(tenantId)).confirm_to_customer) {
            throw new common_1.ForbiddenException('La confirmación al cliente no está activa en esta organización.');
        }
        const phone = dto.whatsapp?.phone?.trim();
        const groupId = dto.whatsapp?.group_id?.trim();
        if (dto.whatsapp && !phone && !groupId)
            throw new common_1.BadRequestException('Indica el teléfono o el grupo de WhatsApp');
        if (!dto.whatsapp && !dto.email)
            throw new common_1.BadRequestException('Elige WhatsApp, correo o ambos');
        const { order, customer, invoice, documents } = await this.context(orderId, tenantId);
        const document = dto.document ?? documents[0];
        if (!documents.includes(document)) {
            throw new common_1.BadRequestException(`Esta orden no tiene ${order_confirmation_util_1.CONFIRMATION_DOCUMENT_LABEL[document].toLowerCase()} para enviar`);
        }
        const card = this.card(order, customer, document, invoice);
        const image = (0, invoice_whatsapp_image_util_1.renderWhatsappCard)((0, order_confirmation_util_1.buildOrderConfirmationSvg)(card));
        const pdf = await this.pdf(order, document, invoice, tenantId);
        const result = {};
        if (dto.whatsapp) {
            const to = groupId ? dto.whatsapp.group_name || 'grupo' : phone;
            result.whatsapp = await this.attempt(to, async () => {
                const destination = groupId ? { group_id: groupId } : { phone };
                const base = { ...destination, reference_type: REFERENCE, reference_id: order.id };
                const caption = (0, order_confirmation_util_1.buildOrderConfirmationCaption)(card);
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
            result.email = await this.attempt(to, () => this.mail.sendViaResend(tenantId, {
                toEmail: to,
                cc: [],
                subject: (0, order_confirmation_util_1.buildOrderConfirmationSubject)(card),
                html: (0, order_confirmation_util_1.buildOrderConfirmationEmail)(card, !!image),
                attachments: [
                    { filename: pdf.fileName, content: pdf.buffer.toString('base64') },
                    ...(image
                        ? [{ filename: 'pedido.png', content: image.toString('base64'), content_id: 'confirmacion' }]
                        : []),
                ],
            }));
        }
        if (dto.remember !== false && (result.whatsapp?.sent || result.email?.sent)) {
            const saved = {
                whatsapp: !!dto.whatsapp,
                phone: phone || customer.order_confirmation?.phone || null,
                group_id: groupId || null,
                group_name: groupId ? dto.whatsapp?.group_name ?? null : null,
                send_email: !!dto.email,
                email: dto.email?.to.trim() || customer.order_confirmation?.email || null,
            };
            await this.customerRepo.update({ id: customer.id, tenant_id: tenantId }, { order_confirmation: saved });
        }
        return result;
    }
    async attempt(to, action) {
        try {
            await action();
            return { sent: true, to };
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'No se pudo enviar';
            this.logger.warn(`Confirmación a cliente: ${message}`);
            return { sent: false, to, message };
        }
    }
    async context(orderId, tenantId) {
        const order = await this.salesOrders.loadOrderForPdf(orderId, tenantId);
        if (!order)
            throw new common_1.NotFoundException('Orden de venta no encontrada');
        const customer = await this.customerRepo.findOne({ where: { id: order.customer_id, tenant_id: tenantId } });
        if (!customer)
            throw new common_1.BadRequestException('La orden no tiene cliente');
        const rules = await this.settings.getRules(tenantId);
        const invoice = await this.stampedInvoice(orderId, tenantId);
        const documents = [
            ...(invoice ? ['invoice'] : []),
            ...(rules.remissions && customer.uses_remissions ? ['remission'] : []),
            'order',
            ...(rules.remissions && !customer.uses_remissions ? ['remission'] : []),
        ];
        return { order, customer, invoice, documents };
    }
    async stampedInvoice(orderId, tenantId) {
        const vigentes = await this.invoices.findVigenteBySource(tenantId, 'sales_orders', orderId);
        return (vigentes.find((invoice) => (invoice.tipo_comprobante || 'I') === 'I' && invoice.invoice_role !== 'advance') ?? null);
    }
    async pdf(order, document, invoice, tenantId) {
        if (document === 'invoice' && invoice) {
            await this.invoices.getPdfDownload(invoice.id, tenantId);
            return this.invoicePdf.getPdfBuffer(await this.invoices.findOne(invoice.id, tenantId));
        }
        const buffer = await this.orderPdf.generatePdf(order, document_language_enum_1.DocumentLanguage.ES, {
            ...(document === 'remission' ? remission_service_1.REMISSION_PDF_LABELS : { title: 'PEDIDO', subtitle: 'Confirmación de pedido' }),
            customerCopy: true,
        });
        return { buffer, fileName: `${document === 'remission' ? 'Remision' : 'Pedido'}-${order.folio}.pdf` };
    }
    card(order, customer, document, invoice) {
        return {
            folio: order.folio,
            customerName: this.customerName(customer),
            issuerName: order.fiscal_configuration?.razon_social?.trim() || order.fiscal_razon_social || '',
            deliveryLabel: deliveryLabel(order.expected_delivery_date, order.expected_delivery_time),
            lines: (order.line_items ?? []).map((line) => ({
                name: line.custom_description || line.product?.name || 'Producto',
                quantity: Number(line.quantity) > 0
                    ? `${Number(line.quantity)} ${line.product_uom?.uom?.name ?? line.base_uom?.name ?? ''}`.trim()
                    : 'Por pesar',
            })),
            document,
            documentFolio: invoice ? this.invoiceFolio(invoice) : null,
        };
    }
    invoiceFolio(invoice) {
        return [invoice.series, invoice.folio].filter(Boolean).join('-');
    }
    customerName(customer) {
        return (customer.company_name?.trim() ||
            [customer.name, customer.lastname].filter(Boolean).join(' ').trim() ||
            'cliente');
    }
};
exports.SalesOrderConfirmationService = SalesOrderConfirmationService;
exports.SalesOrderConfirmationService = SalesOrderConfirmationService = SalesOrderConfirmationService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(customer_entity_1.Customer)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        sales_order_service_1.SalesOrderService,
        sales_order_pdf_service_1.SalesOrderPdfService,
        electronic_invoice_service_1.ElectronicInvoiceService,
        electronic_invoice_pdf_service_1.ElectronicInvoicePdfService,
        sales_order_invoice_email_service_1.SalesOrderInvoiceEmailService,
        whatsapp_message_service_1.WhatsappMessageService,
        whatsapp_session_service_1.WhatsappSessionService,
        sales_order_creation_settings_service_1.SalesOrderCreationSettingsService])
], SalesOrderConfirmationService);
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
function deliveryLabel(date, time) {
    if (!date)
        return '';
    const iso = date instanceof Date ? date.toISOString().slice(0, 10) : String(date).slice(0, 10);
    const [year, month, day] = iso.split('-').map(Number);
    if (!year || !month || !day)
        return '';
    const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
    const label = `${weekday} ${day} de ${MONTHS[month - 1]}`;
    const [hour, minute] = String(time ?? '').split(':').map(Number);
    if (!time || Number.isNaN(hour))
        return label;
    return `${label}, aproximadamente a ${hour % 12 === 1 ? 'la' : 'las'} ${hour % 12 || 12}:${String(minute || 0).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}
//# sourceMappingURL=sales-order-confirmation.service.js.map