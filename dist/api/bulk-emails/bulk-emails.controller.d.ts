import { AddSuppressionDto, AudienceDto, DesignTurnDto, LaunchDto, PageQueryDto, PreviewDto, SaveCampaignDto, SaveSettingsDto, TestEmailDto, TrackingDto } from './dto/bulk-emails.dto';
import { BulkEmailAudienceService } from './services/bulk-email-audience.service';
import { BulkEmailCampaignsService } from './services/bulk-email-campaigns.service';
import { BulkEmailEventsService } from './services/bulk-email-events.service';
import { BulkEmailSettingsService } from './services/bulk-email-settings.service';
import { DesignAgentService } from './services/design-agent.service';
export declare class BulkEmailsController {
    private readonly campaigns;
    private readonly audience;
    private readonly events;
    private readonly settings;
    private readonly designer;
    constructor(campaigns: BulkEmailCampaignsService, audience: BulkEmailAudienceService, events: BulkEmailEventsService, settings: BulkEmailSettingsService, designer: DesignAgentService);
    getSettings(req: any): Promise<{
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
    saveSettings(dto: SaveSettingsDto, req: any): Promise<{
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
    enableTracking(dto: TrackingDto, req: any): Promise<{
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
    disableTracking(req: any): Promise<{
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
    uploadImage(file: {
        buffer: Buffer;
    } | undefined, req: any): Promise<{
        id: `${string}-${string}-${string}-${string}-${string}`;
        url: string | null;
    }>;
    audienceOptions(req: any): Promise<{
        customers: {
            total: number;
            with_email: number;
            groups: {
                id: string;
                name: string;
                total: number;
                with_email: number;
            }[];
        };
        leads: {
            total: number;
            with_email: number;
            groups: {
                id: string;
                name: string;
                total: number;
                with_email: number;
            }[];
        };
    }>;
    countAudience(dto: AudienceDto, req: any): Promise<import("./utils/audience.util").AudienceSummary>;
    preview(dto: PreviewDto, req: any): Promise<{
        gap: string;
        subject: string;
        html: string;
    }>;
    designTurn(dto: DesignTurnDto, req: any): Promise<{
        reply: string;
        name: string;
        subject: string;
        preheader: string;
        design: import("../../entities/bulk-emails/campaign-design.types").CampaignDesign | null;
    }>;
    suppressions(query: PageQueryDto, req: any): Promise<{
        data: any;
        total: number;
        page: number;
        limit: number;
    }>;
    addSuppressions(dto: AddSuppressionDto, req: any): Promise<{
        added: number;
    }>;
    removeSuppression(id: string, req: any): Promise<void>;
    list(query: PageQueryDto, req: any): Promise<{
        data: {
            counts: import("./services/bulk-email-campaigns.service").CampaignCounts;
        }[];
        total: number;
        page: number;
        limit: number;
        stats: {
            [k: string]: number;
        };
        recent: import("./services/bulk-email-campaigns.service").CampaignCounts;
    }>;
    create(dto: SaveCampaignDto, req: any): Promise<any>;
    detail(id: string, req: any): Promise<any>;
    update(id: string, dto: SaveCampaignDto, req: any): Promise<any>;
    remove(id: string, req: any): Promise<void>;
    recipients(id: string, query: PageQueryDto, req: any): Promise<{
        data: any;
        total: number;
        page: number;
        limit: number;
    }>;
    duplicate(id: string, req: any): Promise<{
        id: string;
    }>;
    test(id: string, dto: TestEmailDto, req: any): Promise<{
        email: string;
    }>;
    launch(id: string, dto: LaunchDto, req: any): Promise<any>;
    pause(id: string, req: any): Promise<any>;
    resume(id: string, req: any): Promise<any>;
    cancel(id: string, req: any): Promise<{
        status: string;
    }>;
}
