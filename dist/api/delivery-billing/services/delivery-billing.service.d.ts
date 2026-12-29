import { DataSource } from 'typeorm';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import { ControlDeskSettingsService } from '../../realtime/control-desk-settings.service';
import { RealtimeGateway } from '../../realtime/realtime.gateway';
import { OrderDocumentService } from '../../sales-orders/services/order-document.service';
import { RemissionService } from '../../sales-orders/services/remission.service';
import { SalesOrderInvoicingService } from '../../sales-orders/services/sales-order-invoicing.service';
import { CreateOrderDocumentDto, QueryDeliveryBillingDto, UpdateDocumentSeriesDto } from '../dto/delivery-billing.dto';
import { BillingDocument } from '../utils/order-documents.util';
export declare const DELIVERY_BILLING_EVENT = "delivery-billing:changed";
export declare class DeliveryBillingService {
    private readonly dataSource;
    private readonly rules;
    private readonly documents;
    private readonly invoicing;
    private readonly invoices;
    private readonly remissions;
    private readonly realtime;
    constructor(dataSource: DataSource, rules: ControlDeskSettingsService, documents: OrderDocumentService, invoicing: SalesOrderInvoicingService, invoices: ElectronicInvoiceService, remissions: RemissionService, realtime: RealtimeGateway);
    list(tenantId: string, query: QueryDeliveryBillingDto): Promise<{
        shipments: {
            id: string;
            folio: string | null;
            date: string;
            status: string;
            driver_name: string | null;
            unit: string | null;
            branch_name: string | null;
            route: any;
            ready: number;
            total: number;
            orders: {
                id: string;
                folio: string;
                is_redelivery: boolean;
                sequence: number;
                fiscal_configuration_id: string | null;
                customer_name: any;
                fiscal_name: any;
                status: string;
                assembled: boolean;
                to_weigh: boolean;
                total: number;
                balance: number;
                currency: any;
                billing_class: any;
                suggested: {
                    document: BillingDocument;
                    as_public: boolean;
                    payment: any;
                };
                missing_fiscal: string[];
                public_customer: boolean;
                has_advance: boolean;
                document: import("../utils/order-documents.util").OrderDocumentView | null;
                documents: import("../utils/order-documents.util").OrderDocumentView[];
            }[];
        }[];
    }>;
    private shipments;
    create(tenantId: string, userId: string, orderId: string, dto: CreateOrderDocumentDto): Promise<{
        folio: string;
        invoice_id: null;
    } | {
        folio: string;
        invoice_id: string;
    }>;
    private createDocument;
    cancel(tenantId: string, userId: string, documentId: string): Promise<{
        cancelled: true;
    }>;
    series(tenantId: string): Promise<import("../../sales-orders/services/order-document.service").DocumentSeries>;
    updateSeries(tenantId: string, dto: UpdateDocumentSeriesDto): Promise<import("../../sales-orders/services/order-document.service").DocumentSeries>;
    documentPdf(tenantId: string, orderId: string, shippingId?: string): Promise<{
        buffer: Buffer;
        fileName: string;
    }>;
    driverSheet(tenantId: string, shippingId: string): Promise<{
        buffer: Buffer;
        fileName: string;
    }>;
    private assertEnabled;
    private changed;
}
