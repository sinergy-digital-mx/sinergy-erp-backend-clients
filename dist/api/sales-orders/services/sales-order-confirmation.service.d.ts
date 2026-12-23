import { Repository } from 'typeorm';
import { Customer } from '../../../entities/customers/customer.entity';
import { ElectronicInvoicePdfService } from '../../electronic-invoicing/services/electronic-invoice-pdf.service';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import { WhatsappMessageService } from '../../whatsapp/services/whatsapp-message.service';
import { WhatsappSessionService } from '../../whatsapp/services/whatsapp-session.service';
import { SendOrderConfirmationDto } from '../dto/send-order-confirmation.dto';
import { OrderConfirmationDocument } from '../utils/order-confirmation.util';
import { SalesOrderCreationSettingsService } from './sales-order-creation-settings.service';
import { SalesOrderInvoiceEmailService } from './sales-order-invoice-email.service';
import { SalesOrderPdfService } from './sales-order-pdf.service';
import { SalesOrderService } from './sales-order.service';
export interface ChannelResult {
    sent: boolean;
    to: string;
    message?: string;
}
export declare class SalesOrderConfirmationService {
    private readonly customerRepo;
    private readonly salesOrders;
    private readonly orderPdf;
    private readonly invoices;
    private readonly invoicePdf;
    private readonly mail;
    private readonly whatsapp;
    private readonly sessions;
    private readonly settings;
    private readonly logger;
    constructor(customerRepo: Repository<Customer>, salesOrders: SalesOrderService, orderPdf: SalesOrderPdfService, invoices: ElectronicInvoiceService, invoicePdf: ElectronicInvoicePdfService, mail: SalesOrderInvoiceEmailService, whatsapp: WhatsappMessageService, sessions: WhatsappSessionService, settings: SalesOrderCreationSettingsService);
    compose(orderId: string, tenantId: string): Promise<{
        folio: string;
        customer_name: string;
        configured: boolean;
        whatsapp: boolean;
        phone: string;
        group: {
            id: string;
            name: string;
        } | null;
        send_email: boolean;
        email: string;
        documents: {
            key: OrderConfirmationDocument;
            label: string;
        }[];
        last_sent: any;
    }>;
    groups(tenantId: string): Promise<{
        data: {
            id: string;
            name: string;
        }[];
    }>;
    send(orderId: string, dto: SendOrderConfirmationDto, tenantId: string, userId: string): Promise<{
        whatsapp?: ChannelResult;
        email?: ChannelResult;
    }>;
    private attempt;
    private context;
    private stampedInvoice;
    private pdf;
    private card;
    private invoiceFolio;
    private customerName;
}
export declare function deliveryLabel(date: Date | string | null, time: string | null): string;
