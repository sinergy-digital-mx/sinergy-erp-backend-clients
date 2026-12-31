import type { CampaignDesign } from '../../../entities/bulk-emails/campaign-design.types';
import { AiClientService } from '../../ai/services/ai-client.service';
import type { DesignTurnDto } from '../dto/bulk-emails.dto';
import { BulkEmailSettingsService } from './bulk-email-settings.service';
export declare class DesignAgentService {
    private readonly ai;
    private readonly settings;
    constructor(ai: AiClientService, settings: BulkEmailSettingsService);
    turn(tenantId: string, dto: DesignTurnDto): Promise<{
        reply: string;
        name: string;
        subject: string;
        preheader: string;
        design: CampaignDesign | null;
    }>;
}
export declare function renameImages<T>(value: T | CampaignDesign | null, names: Map<string, string>): unknown;
