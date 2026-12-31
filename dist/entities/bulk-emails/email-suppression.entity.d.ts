export type SuppressionReason = 'unsubscribed' | 'bounced' | 'complained' | 'manual';
export declare class EmailSuppression {
    id: string;
    tenant_id: string;
    email: string;
    reason: SuppressionReason;
    campaign_id: string | null;
    created_at: string;
}
