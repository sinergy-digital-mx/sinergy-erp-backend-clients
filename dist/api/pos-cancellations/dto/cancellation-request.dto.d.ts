export declare class CancellationTargetDto {
    sales_order_id?: string;
    quotation_id?: string;
}
export declare class CreateCancellationRequestDto extends CancellationTargetDto {
    reason?: string;
}
export declare class RejectCancellationRequestDto {
    note?: string;
}
