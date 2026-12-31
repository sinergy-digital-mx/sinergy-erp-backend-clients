export type RecipientStatus = 'pending' | 'sending' | 'sent' | 'failed' | 'skipped';
export declare class EmailCampaignRecipient {
    id: string;
    tenant_id: string;
    campaign_id: string;
    position: number;
    email: string;
    first_name: string;
    full_name: string;
    company: string;
    source: 'customer' | 'lead' | 'extra';
    source_id: string | null;
    status: RecipientStatus;
    batch_id: string | null;
    batch_at: string | null;
    provider_id: string | null;
    error: string | null;
    sent_at: string | null;
    delivered_at: string | null;
    opened_at: string | null;
    clicked_at: string | null;
    bounced_at: string | null;
    complained_at: string | null;
    unsubscribed_at: string | null;
}
