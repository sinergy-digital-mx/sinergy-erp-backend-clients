export declare class CreateControlDeskPositionDto {
    billing_branch_id: string;
    code: string;
    name?: string;
    row?: number;
    col?: number;
    sort_order?: number;
    is_active?: boolean;
    kind?: 'assembly' | 'storage';
}
