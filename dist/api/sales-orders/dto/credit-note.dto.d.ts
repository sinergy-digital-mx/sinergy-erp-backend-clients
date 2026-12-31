export declare const CREDIT_NOTE_REASONS: readonly ["not_received", "damaged", "quantity", "price", "discount", "other"];
export type CreditNoteReason = (typeof CREDIT_NOTE_REASONS)[number];
export declare class CreditNoteLineDto {
    concept: number;
    quantity: number;
    unit_price?: number;
}
export declare class CreateCreditNoteDto {
    invoice_id: string;
    from_return?: boolean;
    lines: CreditNoteLineDto[];
    reason: CreditNoteReason;
    notes?: string;
}
export declare class QueryCreditNotesDto {
    customer_id?: number;
    search?: string;
    page?: number;
    limit?: number;
}
export declare class ResolveCreditNoteDto {
    approve: boolean;
    note?: string;
}
