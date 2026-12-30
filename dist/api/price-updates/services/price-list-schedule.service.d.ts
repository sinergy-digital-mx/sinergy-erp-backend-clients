import { PriceListVersionsService } from './price-list-versions.service';
export declare class PriceListScheduleService {
    private readonly versions;
    private readonly logger;
    private running;
    constructor(versions: PriceListVersionsService);
    publishDue(): Promise<void>;
}
