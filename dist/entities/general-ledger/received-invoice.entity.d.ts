export declare class ReceivedInvoice {
    id: string;
    tenant_id: string;
    fiscal_configuration_id: string;
    uuid: string;
    type: string;
    date: string;
    folio: string | null;
    rfc: string;
    name: string;
    description: string | null;
    payment_method: string | null;
    currency: string;
    total: number;
    xml: string;
    cancelled_at: Date | null;
    dismissed_at: Date | null;
    purchase_order_id: string | null;
    purchase_order_document_id: string | null;
    created_at: Date;
}
