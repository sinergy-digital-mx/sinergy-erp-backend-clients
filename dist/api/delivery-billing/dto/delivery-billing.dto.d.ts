import type { ShippingDocumentStatus } from '../../../entities/logistics/shipping-document.entity';
import type { OrderDocumentKind } from '../../../entities/sales-orders/order-document.entity';
import type { BillingDocument } from '../utils/order-documents.util';
export declare const BILLING_PAYMENTS: readonly ["cash", "transfer", "pending", "credit"];
export type BillingPayment = (typeof BILLING_PAYMENTS)[number];
export declare class QueryDeliveryBillingDto {
    from: string;
    to: string;
    billing_branch_id?: string;
}
export declare class CreateOrderDocumentDto {
    document: BillingDocument;
    payment: BillingPayment;
    uso_cfdi?: string;
    as_public?: boolean;
    regimen_fiscal?: string;
}
export declare class UpdateDocumentSeriesDto {
    kind: OrderDocumentKind;
    next_number: number;
    fiscal_configuration_id?: string;
}
export declare class QueryDriverReturnsDto {
    status?: 'pending' | 'closed' | 'all';
    billing_branch_id?: string;
    date_from?: string;
    date_to?: string;
}
export declare class CheckShippingDocumentDto {
    status: ShippingDocumentStatus;
    amount_received?: number;
    notes?: string;
}
export declare class CloseDriverReturnDto {
    notes?: string;
}
