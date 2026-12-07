import { Repository } from 'typeorm';
import { Lead } from '../../entities/leads/lead.entity';
import { LeadStatus } from '../../entities/leads/lead-status.entity';
import { LeadActivity } from '../../entities/leads/lead-activity.entity';
import { SubmitPublicLeadDto } from './dto/submit-public-lead.dto';
export interface PublicLeadContext {
    ip: string;
    origin?: string;
}
export declare class PublicLeadsService {
    private readonly leadRepo;
    private readonly statusRepo;
    private readonly activityRepo;
    private readonly logger;
    private readonly limiter;
    constructor(leadRepo: Repository<Lead>, statusRepo: Repository<LeadStatus>, activityRepo: Repository<LeadActivity>);
    submit(dto: SubmitPublicLeadDto, ctx: PublicLeadContext): Promise<{
        ok: true;
    }>;
    private buildNote;
    private verifyTurnstile;
}
