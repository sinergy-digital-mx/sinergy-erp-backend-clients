export declare class PlannerPlacementItemDto {
    sales_order_id: string;
    planned_date?: string | null;
    sort_order: number;
    planner_shipment_id?: string | null;
}
export declare class UpdatePlannerPlacementsDto {
    placements: PlannerPlacementItemDto[];
}
