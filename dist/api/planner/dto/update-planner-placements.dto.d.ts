export declare class PlannerPlacementItemDto {
    sales_order_id: string;
    planned_date?: string | null;
    sort_order: number;
}
export declare class UpdatePlannerPlacementsDto {
    placements: PlannerPlacementItemDto[];
}
