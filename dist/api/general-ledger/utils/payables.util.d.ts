export type PayableBucket = 'late_7' | 'late_14' | 'late_21' | 'late_more' | 'soon' | 'later' | 'no_date';
export interface PayableItem {
    id: string;
    kind: 'purchase' | 'invoice';
    folio: string;
    invoice_folio: string | null;
    uuid: string | null;
    payment_method: string | null;
    date: string;
    due_date: string | null;
    currency: string;
    total: number;
    paid: number;
    pending: number;
    bucket: PayableBucket;
    days_late: number;
}
export declare const endOfMonth: (date: string) => string;
export declare function dueDate(input: {
    method: string | null;
    invoiced_on: string;
    credit_from: string;
    credit_days: number | null;
}): string | null;
export declare function bucketOf(due: string | null, today: string): {
    bucket: PayableBucket;
    days_late: number;
};
export declare function sumBuckets(items: PayableItem[]): Record<PayableBucket, number>;
