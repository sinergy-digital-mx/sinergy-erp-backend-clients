import type { CampaignContent } from '../../../entities/bulk-emails/email-campaign.entity';
export interface CampaignBrand {
    company_name: string;
    address: string;
    color: string;
    logo_url: string | null;
}
export interface CampaignPerson {
    first_name: string;
    full_name: string;
    company: string;
}
export interface RenderInput {
    subject: string;
    preheader: string;
    content: CampaignContent;
    brand: CampaignBrand;
    person: CampaignPerson;
    image_url: string | null;
    unsubscribe_url: string;
}
export declare const escapeHtml: (value: string) => string;
export declare function fillTokens(text: string, person: CampaignPerson, encode?: (value: string) => string): string;
export declare const isSafeLink: (url: string) => boolean;
export declare function formatBody(text: string, color: string): string;
export declare function renderCampaign(input: RenderInput): {
    subject: string;
    html: string;
};
