import { PlannerWeekQueryDto } from './dto/planner-week-query.dto';
import { UpdatePlannerPlacementsDto } from './dto/update-planner-placements.dto';
import { PlannerService } from './planner.service';
import { CreatePlannerShipmentDto, UpdatePlannerShipmentDto } from './dto/planner-shipment.dto';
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
            id: string;
        };
    }): Promise<{
        updated: number;
    }>;
    createShipment(dto: CreatePlannerShipmentDto, req: {
        user: {
            tenant_id: string;
            id: string;
        };
    }): Promise<import("./planner-week.util").PlannerShipmentCard>;
    updateShipment(id: string, dto: UpdatePlannerShipmentDto, req: {
        user: {
            tenant_id: string;
            id: string;
        };
    }): Promise<import("./planner-week.util").PlannerShipmentCard>;
    deleteShipment(id: string, req: {
        user: {
            tenant_id: string;
            id: string;
        };
    }): Promise<{
        deleted: true;
    }>;
}
