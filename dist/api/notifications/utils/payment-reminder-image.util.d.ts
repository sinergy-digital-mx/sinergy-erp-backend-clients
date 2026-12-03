export interface ReminderImageItem {
    label: string;
    dueDate: string;
    daysOverdue: number;
    total: string;
    interest?: string | null;
}
export interface ReminderImageInput {
    organizationName: string;
    organizationRfc?: string | null;
    logoData?: string | null;
    customerName: string;
    totalDue: string;
    interestTotal?: string | null;
    contractNumber: string;
    lot?: string | null;
    items: ReminderImageItem[];
}
export declare function buildPaymentReminderSvg(input: ReminderImageInput): string;
export declare function renderPaymentReminderImage(input: ReminderImageInput): Buffer | null;
