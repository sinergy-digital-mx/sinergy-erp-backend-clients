export declare class PaymentReminderConfigDto {
    kinds?: string[];
    min_days_overdue?: number;
    repeat_every_days?: number;
}
export declare class CreateNotificationRuleDto {
    type?: string;
    name: string;
    description?: string | null;
    channels: string[];
    enabled?: boolean;
    times_per_day?: number;
    send_times?: string[];
    timezone?: string;
    config?: PaymentReminderConfigDto;
    message_template?: string | null;
}
export declare class UpdateNotificationRuleDto {
    name?: string;
    description?: string | null;
    channels?: string[];
    enabled?: boolean;
    times_per_day?: number;
    send_times?: string[];
    timezone?: string;
    config?: PaymentReminderConfigDto;
    message_template?: string | null;
}
export declare class PreviewPaymentReminderDto {
    config?: PaymentReminderConfigDto;
    message_template?: string | null;
    timezone?: string;
    include_image?: boolean;
}
export declare class QueryNotificationDeliveriesDto {
    page?: number;
    limit?: number;
    rule_id?: string;
    contract_id?: string;
    channel?: string;
    status?: string;
    trigger?: string;
    search?: string;
}
export declare class SendContractPaymentReminderDto {
    channels?: string[];
    phone?: string;
    email?: string;
    message?: string;
    kinds?: string[];
}
