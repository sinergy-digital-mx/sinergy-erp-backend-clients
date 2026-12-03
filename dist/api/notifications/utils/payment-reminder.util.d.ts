import { PaymentReminderConfig, PaymentReminderKind } from '../notifications.constants';
export interface ReminderInstallmentInput {
    id: string;
    kind: PaymentReminderKind;
    payment_number: string | number;
    amount: number | string;
    amount_pending: number | string;
    status: string;
    due_date: Date | string | null;
    late_interest_amount?: number | string | null;
    late_interest_waived?: boolean | number | null;
}
export interface ReminderCustomerInput {
    id: number;
    name?: string | null;
    lastname?: string | null;
    email?: string | null;
    additional_email?: string | null;
    phone?: string | null;
    phone_code?: string | null;
    additional_phone?: string | null;
    additional_phone_code?: string | null;
}
export interface ReminderContractInput {
    id: string;
    contract_number: string;
    status: string;
    currency?: string | null;
    interest_rate?: number | string | null;
    payment_due_day?: number | string | null;
    fiscal_configuration_id?: string | null;
    lot?: string | null;
    customer: ReminderCustomerInput | null;
    installments: ReminderInstallmentInput[];
}
export interface PaymentReminderItem {
    id: string;
    kind: PaymentReminderKind;
    payment_number: string;
    due_date: string;
    days_overdue: number;
    pending: number;
    interest: number;
    total: number;
}
export interface PaymentReminderGroup {
    contract_id: string;
    contract_number: string;
    fiscal_configuration_id: string | null;
    currency: string;
    lot: string;
    customer_id: number;
    customer_name: string;
    first_name: string;
    phone: string;
    email: string;
    items: PaymentReminderItem[];
    pending_total: number;
    interest_total: number;
    total_due: number;
    max_days_overdue: number;
}
export declare function isContractRemindable(status?: string | null): boolean;
export declare function normalizeReminderConfig(raw?: Partial<PaymentReminderConfig> | null): PaymentReminderConfig;
export declare function buildPaymentReminderGroups(contracts: ReminderContractInput[], config: PaymentReminderConfig, today?: Date): PaymentReminderGroup[];
export declare function formatReminderMoney(amount: number, currency: string): string;
export declare function formatReminderDate(key: string): string;
export declare function reminderItemLabel(item: Pick<PaymentReminderItem, 'kind' | 'payment_number'>): string;
export declare function overdueCountLabel(count: number): string;
export declare const DEFAULT_PAYMENT_REMINDER_TEMPLATE: string;
export declare const PAYMENT_REMINDER_TEMPLATE_VARIABLES: readonly [{
    readonly key: "{nombre}";
    readonly label: "Nombre del cliente";
}, {
    readonly key: "{pagos}";
    readonly label: "\"2 pagos vencidos\"";
}, {
    readonly key: "{contrato}";
    readonly label: "Número de contrato";
}, {
    readonly key: "{lote}";
    readonly label: "Lote y manzana";
}, {
    readonly key: "{total}";
    readonly label: "Total a pagar hoy";
}, {
    readonly key: "{interes}";
    readonly label: "Interés moratorio";
}];
export declare function reminderTemplateValues(group: PaymentReminderGroup): Record<string, string>;
export declare function renderReminderTemplate(template: string, values: Record<string, string>): string;
export declare function buildPaymentReminderCaption(group: PaymentReminderGroup, template?: string | null): string;
export declare function paymentReminderSubject(group: PaymentReminderGroup, organizationName?: string | null): string;
export declare function paymentReminderEmailHtml(caption: string, imageCid: string | null): string;
export declare function reminderPayloadSummary(group: PaymentReminderGroup): {
    customer_name: string;
    contract_number: string;
    currency: string;
    total_due: number;
    pending_total: number;
    interest_total: number;
    max_days_overdue: number;
    items: {
        kind: "payment" | "downpayment";
        payment_number: string;
        due_date: string;
        days_overdue: number;
        total: number;
        interest: number;
    }[];
};
