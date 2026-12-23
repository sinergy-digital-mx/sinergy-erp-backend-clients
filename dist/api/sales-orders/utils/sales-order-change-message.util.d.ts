export interface SalesOrderChangeMessageInput {
    folio: string;
    customer?: string | null;
    delivery_date?: string | null;
    delivery_time?: string | null;
    author?: string | null;
    changes: string[];
}
export declare function buildSalesOrderChangeMessage(input: SalesOrderChangeMessageInput): string;
export declare function formatChangeDate(value?: string | null): string;
export declare function formatChangeTime(value?: string | null): string;
