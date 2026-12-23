export interface DirectCorteSaleRow {
    folio: string;
    created_at: Date | string;
    total: number;
}
export interface DirectCorteProductRow {
    name: string;
    quantity: number;
    total: number;
}
export interface DirectCorteTicketInput {
    number: number;
    shiftDate: string;
    openedAt: Date | string;
    closedAt: Date | string | null;
    sales: DirectCorteSaleRow[];
    products: DirectCorteProductRow[];
}
export declare function toUtcDate(value: Date | string): Date;
export declare function formatCorteTime(value: Date | string): string;
export declare function formatCorteDate(shiftDate: string): string;
export declare function buildDirectCorteTicketLines(input: DirectCorteTicketInput): string[];
