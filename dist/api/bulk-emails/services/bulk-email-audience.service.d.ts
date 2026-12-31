import { DataSource } from 'typeorm';
import type { CampaignAudience } from '../../../entities/bulk-emails/email-campaign.entity';
export declare class BulkEmailAudienceService {
    private readonly db;
    constructor(db: DataSource);
    options(tenantId: string): Promise<{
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
    resolve(tenantId: string, audience: CampaignAudience): Promise<{
        members: import("../utils/audience.util").AudienceMember[];
        summary: import("../utils/audience.util").AudienceSummary;
    }>;
    private people;
    private groups;
}
