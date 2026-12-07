import { PublicLeadsService } from './public-leads.service';
import { SubmitPublicLeadDto } from './dto/submit-public-lead.dto';
export declare class PublicLeadsController {
    private readonly publicLeadsService;
    constructor(publicLeadsService: PublicLeadsService);
    submit(dto: SubmitPublicLeadDto, req: any): Promise<{
        ok: true;
    }>;
}
