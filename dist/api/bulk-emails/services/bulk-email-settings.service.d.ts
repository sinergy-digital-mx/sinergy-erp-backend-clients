import { Repository } from 'typeorm';
import { S3Service } from '../../../common/services/s3.service';
import { EmailCampaignImage } from '../../../entities/bulk-emails/email-campaign-image.entity';
import { EmailCampaignSettings } from '../../../entities/bulk-emails/email-campaign-settings.entity';
import { AiSettingsService } from '../../ai/services/ai-settings.service';
import { MailerConfigurationEncryptionService } from '../../mailer-configuration/services/encryption.service';
import type { SaveSettingsDto } from '../dto/bulk-emails.dto';
import type { CampaignBrand } from '../utils/campaign-html.util';
import { ResendClientService } from './resend-client.service';
export declare class BulkEmailSettingsService {
    private readonly settings;
    private readonly images;
    private readonly s3;
    private readonly encryption;
    private readonly resend;
    private readonly ai;
    constructor(settings: Repository<EmailCampaignSettings>, images: Repository<EmailCampaignImage>, s3: S3Service, encryption: MailerConfigurationEncryptionService, resend: ResendClientService, ai: AiSettingsService);
    find(tenantId: string): Promise<EmailCampaignSettings>;
    view(tenantId: string): Promise<{
        company_name: string;
        address: string;
        color: string;
        logo_id: string | null;
        logo_url: string | null;
        daily_limit: number;
        ai: boolean;
        tracking: boolean;
        tracking_url: string;
        sender: {
            name: string;
            email: string;
            reply_to: string;
        } | null;
    }>;
    save(tenantId: string, dto: SaveSettingsDto): Promise<{
        company_name: string;
        address: string;
        color: string;
        logo_id: string | null;
        logo_url: string | null;
        daily_limit: number;
        ai: boolean;
        tracking: boolean;
        tracking_url: string;
        sender: {
            name: string;
            email: string;
            reply_to: string;
        } | null;
    }>;
    brand(settings: EmailCampaignSettings): CampaignBrand;
    enableTracking(tenantId: string, manualSecret?: string): Promise<{
        company_name: string;
        address: string;
        color: string;
        logo_id: string | null;
        logo_url: string | null;
        daily_limit: number;
        ai: boolean;
        tracking: boolean;
        tracking_url: string;
        sender: {
            name: string;
            email: string;
            reply_to: string;
        } | null;
    }>;
    disableTracking(tenantId: string): Promise<{
        company_name: string;
        address: string;
        color: string;
        logo_id: string | null;
        logo_url: string | null;
        daily_limit: number;
        ai: boolean;
        tracking: boolean;
        tracking_url: string;
        sender: {
            name: string;
            email: string;
            reply_to: string;
        } | null;
    }>;
    trackingSecret(tenantId: string): Promise<string | null>;
    uploadImage(tenantId: string, file?: {
        buffer: Buffer;
    }): Promise<{
        id: `${string}-${string}-${string}-${string}-${string}`;
        url: string | null;
    }>;
    requireImage(tenantId: string, id: string): Promise<void>;
    requireImages(tenantId: string, ids: string[]): Promise<void>;
    readImage(id: string): Promise<{
        buffer: Buffer;
        type: string;
    }>;
    imageUrl(id: string | null | undefined): string | null;
    private trackingUrl;
}
