export type PriceListSendChannel = 'email' | 'download';
export declare class PriceListVersionSend {
    id: string;
    tenant_id: string;
    version_id: string | null;
    price_list_id: string;
    customer_id: string | null;
    channel: PriceListSendChannel;
    formats: string;
    to_email: string | null;
    subject: string | null;
    status: 'sent' | 'failed';
    error_message: string | null;
    sent_by: string | null;
    sent_at: Date;
}
