export declare class PurchaseOrderAssistantTurnDto {
    message?: string;
    history?: string;
    draft?: string;
    vendor_id?: string;
    billing_branch_id?: string;
}
export declare class PurchaseOrderAssistantReviewDto {
    vendor_id?: string;
    product_ids: string[];
    invoice_numbers: string[];
}
export declare class PurchaseAssistantLearnItemDto {
    ref: string;
    code?: string;
    product_id: string;
}
export declare class PurchaseOrderAssistantLearnDto {
    vendor_id: string;
    items: PurchaseAssistantLearnItemDto[];
}
