export declare class SalesOrderAssistantTurnDto {
    message?: string;
    history?: string;
    lines?: string;
    customer_id?: string;
    billing_branch_id?: string;
    notes?: string;
}
export declare class SalesOrderAssistantUnitsDto {
    customer_id: string;
    product_ids: string[];
}
export declare class AssistantLearnItemDto {
    ref: string;
    product_id: string;
}
export declare class SalesOrderAssistantLearnDto {
    customer_id?: string;
    items: AssistantLearnItemDto[];
}
