export interface CustomerChangeFacts {
    type: string | null;
    status: string;
    paymentStatus: string;
    payments: number;
    invoices: number;
    documents: number;
    stops: number;
}
export declare function customerChangeBlock(facts: CustomerChangeFacts): string | null;
