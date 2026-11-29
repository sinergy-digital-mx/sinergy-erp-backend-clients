import { DataSource } from 'typeorm';
import { UpdatePlannerPlacementsDto } from './dto/update-planner-placements.dto';
import { PlannerWeekBucket } from './planner-week.util';
export declare class PlannerService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    getWeek(tenantId: string, from?: string): Promise<PlannerWeekBucket>;
    savePlacements(tenantId: string, dto: UpdatePlannerPlacementsDto): Promise<{
        updated: number;
    }>;
    private anchorDate;
    private toCard;
}
