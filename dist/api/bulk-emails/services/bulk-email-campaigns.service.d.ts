import { DataSource, Repository } from 'typeorm';
import { EmailCampaign } from '../../../entities/bulk-emails/email-campaign.entity';
import type { AudienceDto, LaunchDto, PageQueryDto, PreviewDto, SaveCampaignDto } from '../dto/bulk-emails.dto';
import { BulkEmailAudienceService } from './bulk-email-audience.service';
import { BulkEmailSettingsService } from './bulk-email-settings.service';
import { ResendClientService } from './resend-client.service';
export declare const COUNTS_SQL = "\n  COUNT(*) AS total,\n  COALESCE(SUM(r.status IN ('pending', 'sending')), 0) AS pending,\n  COALESCE(SUM(r.status = 'sent'), 0) AS sent,\n  COALESCE(SUM(r.status = 'failed'), 0) AS failed,\n  COALESCE(SUM(r.status = 'skipped'), 0) AS skipped,\n  COUNT(r.delivered_at) AS delivered, COUNT(r.opened_at) AS opened, COUNT(r.clicked_at) AS clicked,\n  COUNT(r.bounced_at) AS bounced, COUNT(r.complained_at) AS complained, COUNT(r.unsubscribed_at) AS unsubscribed";
declare const COUNT_KEYS: readonly ["total", "pending", "sent", "failed", "skipped", "delivered", "opened", "clicked", "bounced", "complained", "unsubscribed"];
export type CampaignCounts = Record<(typeof COUNT_KEYS)[number], number>;
export declare class BulkEmailCampaignsService {
    private readonly campaigns;
    private readonly db;
    private readonly audience;
    private readonly settings;
    private readonly resend;
    constructor(campaigns: Repository<EmailCampaign>, db: DataSource, audience: BulkEmailAudienceService, settings: BulkEmailSettingsService, resend: ResendClientService);
    list(tenantId: string, query: PageQueryDto): Promise<{
        data: {
            counts: CampaignCounts;
        }[];
        total: number;
        page: number;
        limit: number;
        stats: {
            [k: string]: number;
        };
        recent: CampaignCounts;
    }>;
    detail(tenantId: string, id: string): Promise<any>;
    recipients(tenantId: string, id: string, query: PageQueryDto): Promise<{
        data: any;
        total: number;
        page: number;
        limit: number;
    }>;
    save(tenantId: string, userId: string, dto: SaveCampaignDto, id?: string): Promise<any>;
    duplicate(tenantId: string, userId: string, id: string): Promise<{
        id: string;
    }>;
    remove(tenantId: string, id: string): Promise<void>;
    countAudience(tenantId: string, audience: AudienceDto): Promise<import("../utils/audience.util").AudienceSummary>;
    preview(tenantId: string, dto: PreviewDto, editable?: boolean): Promise<{
        gap: string;
        subject: string;
        html: string;
    }>;
    sendTest(tenantId: string, id: string, email: string): Promise<{
        email: string;
    }>;
    launch(tenantId: string, userId: string, id: string, dto: LaunchDto): Promise<any>;
    pause(tenantId: string, id: string): Promise<any>;
    resume(tenantId: string, id: string): Promise<any>;
    cancel(tenantId: string, id: string): Promise<{
        status: string;
    }>;
    private move;
    private require;
    private assertComplete;
}
export {};
