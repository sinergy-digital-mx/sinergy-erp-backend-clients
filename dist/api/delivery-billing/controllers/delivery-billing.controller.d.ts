import { CreateOrderDocumentDto, QueryDeliveryBillingDto, UpdateDocumentSeriesDto } from '../dto/delivery-billing.dto';
import { DeliveryBillingService } from '../services/delivery-billing.service';
export declare class DeliveryBillingController {
    private readonly service;
    constructor(service: DeliveryBillingService);
    list(query: QueryDeliveryBillingDto, req: any): Promise<{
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
                    document: import("../utils/order-documents.util").BillingDocument;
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
    series(req: any): Promise<import("../../sales-orders/services/order-document.service").DocumentSeries>;
    updateSeries(dto: UpdateDocumentSeriesDto, req: any): Promise<import("../../sales-orders/services/order-document.service").DocumentSeries>;
    create(id: string, dto: CreateOrderDocumentDto, req: any): Promise<{
        folio: string;
        invoice_id: null;
    } | {
        folio: string;
        invoice_id: string;
    }>;
    documentPdf(id: string, shippingId: string | undefined, req: any, res: any): Promise<void>;
    cancel(id: string, req: any): Promise<{
        cancelled: true;
    }>;
    sheet(id: string, req: any, res: any): Promise<void>;
}
