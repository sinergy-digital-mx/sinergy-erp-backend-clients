import { PlannerWeekQueryDto } from './dto/planner-week-query.dto';
import { UpdatePlannerPlacementsDto } from './dto/update-planner-placements.dto';
import { PlannerService } from './planner.service';
export declare class PlannerController {
    private readonly planner;
    constructor(planner: PlannerService);
    week(query: PlannerWeekQueryDto, req: {
        user: {
            tenant_id: string;
        };
    }): Promise<import("./planner-week.util").PlannerWeekBucket>;
    save(dto: UpdatePlannerPlacementsDto, req: {
        user: {
            tenant_id: string;
        };
    }): Promise<{
        updated: number;
    }>;
}
