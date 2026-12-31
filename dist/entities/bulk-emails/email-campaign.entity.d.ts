import type { CampaignDesign } from './campaign-design.types';
export type CampaignStatus = 'draft' | 'scheduled' | 'sending' | 'paused' | 'sent' | 'cancelled';
export type AudienceScope = 'none' | 'all' | 'groups';
export interface CampaignAudience {
    customers: AudienceScope;
    customer_groups: string[];
    leads: AudienceScope;
    lead_groups: string[];
    extra: Array<{
        email: string;
        name?: string;
    }>;
}
export interface CampaignContent {
    mode: 'design' | 'simple' | 'html';
    design?: CampaignDesign | null;
    title?: string;
    body?: string;
    image_id?: string | null;
    button_text?: string;
    button_url?: string;
    html?: string;
}
export declare class EmailCampaign {
    id: string;
    tenant_id: string;
    name: string;
    subject: string;
    preheader: string;
    content: CampaignContent;
    audience: CampaignAudience;
    status: CampaignStatus;
    scheduled_at: string | null;
    started_at: string | null;
    finished_at: string | null;
    resume_at: string | null;
    notice: string | null;
    attempts: number;
    consent_by: string | null;
    consent_at: string | null;
    created_by: string;
    created_at: Date;
    updated_at: Date;
}
