export declare const NOTIFICATIONS_MODULE_CODE = "notifications";
export declare const NOTIFICATIONS_ENTITY_CODE = "notifications";
export declare const NOTIFICATION_TYPES: readonly ["payment_reminder"];
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];
export declare const NOTIFICATION_CHANNELS: readonly ["whatsapp", "email", "sms"];
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];
export declare const NOTIFICATION_DELIVERY_STATUSES: readonly ["sent", "queued", "failed", "skipped"];
export type NotificationDeliveryStatus = (typeof NOTIFICATION_DELIVERY_STATUSES)[number];
export declare const NOTIFICATION_TRIGGERS: readonly ["scheduled", "manual"];
export type NotificationTrigger = (typeof NOTIFICATION_TRIGGERS)[number];
export declare const PAYMENT_REMINDER_KINDS: readonly ["payment", "downpayment"];
export type PaymentReminderKind = (typeof PAYMENT_REMINDER_KINDS)[number];
export declare const DEFAULT_NOTIFICATION_TIMEZONE = "America/Tijuana";
export declare const RECOMMENDED_SEND_TIMES: Record<1 | 2, string[]>;
export interface PaymentReminderConfig {
    kinds: PaymentReminderKind[];
    min_days_overdue: number;
    repeat_every_days: number;
}
export declare const DEFAULT_PAYMENT_REMINDER_CONFIG: PaymentReminderConfig;
export declare const PAYMENT_REMINDER_REFERENCE_TYPE = "payment_reminder";
export declare const SMS_NOT_AVAILABLE_MESSAGE = "El env\u00EDo por SMS estar\u00E1 disponible pr\u00F3ximamente.";
