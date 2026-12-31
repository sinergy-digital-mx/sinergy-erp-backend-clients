import type { CampaignDesign } from '../../../entities/bulk-emails/campaign-design.types';
import type { AudienceScope } from '../../../entities/bulk-emails/email-campaign.entity';
export declare class ExtraRecipientDto {
    email: string;
    name?: string;
}
export declare class AudienceDto {
    customers: AudienceScope;
    customer_groups: string[];
    leads: AudienceScope;
    lead_groups: string[];
    extra: ExtraRecipientDto[];
}
export declare class ContentDto {
    mode: 'design' | 'simple' | 'html';
    design?: CampaignDesign | null;
    title?: string;
    body?: string;
    image_id?: string | null;
    button_text?: string;
    button_url?: string;
    html?: string;
}
export declare class SaveCampaignDto {
    name: string;
    subject: string;
    preheader: string;
    content: ContentDto;
    audience: AudienceDto;
}
export declare class PreviewDto {
    subject: string;
    preheader: string;
    content: ContentDto;
}
export declare class DesignHistoryDto {
    role: 'user' | 'assistant';
    text: string;
}
export declare class DesignTurnDto {
    message: string;
    history: DesignHistoryDto[];
    name: string;
    subject: string;
    preheader: string;
    design?: CampaignDesign | null;
    images: string[];
    attached: string[];
}
export declare class TestEmailDto {
    email: string;
}
export declare class LaunchDto {
    expected: number;
    consent: boolean;
    scheduled_at?: string | null;
}
export declare class PageQueryDto {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
}
export declare class AddSuppressionDto {
    emails: string[];
}
export declare class SaveSettingsDto {
    company_name: string;
    address: string;
    color: string;
    logo_id?: string | null;
    daily_limit: number;
}
export declare class TrackingDto {
    secret?: string;
}
