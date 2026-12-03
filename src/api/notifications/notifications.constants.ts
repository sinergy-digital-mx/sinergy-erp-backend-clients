export const NOTIFICATIONS_MODULE_CODE = 'notifications';
export const NOTIFICATIONS_ENTITY_CODE = 'notifications';

/** Tipos de notificación. Por ahora solo recordatorio de pago vencido. */
export const NOTIFICATION_TYPES = ['payment_reminder'] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/** Canales. SMS se acepta en el modelo pero aún no envía (queda "skipped"). */
export const NOTIFICATION_CHANNELS = ['whatsapp', 'email', 'sms'] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export const NOTIFICATION_DELIVERY_STATUSES = ['sent', 'queued', 'failed', 'skipped'] as const;
export type NotificationDeliveryStatus = (typeof NOTIFICATION_DELIVERY_STATUSES)[number];

export const NOTIFICATION_TRIGGERS = ['scheduled', 'manual'] as const;
export type NotificationTrigger = (typeof NOTIFICATION_TRIGGERS)[number];

/** Cuotas que cubre el recordatorio: mensualidades y/o enganche en pagos. */
export const PAYMENT_REMINDER_KINDS = ['payment', 'downpayment'] as const;
export type PaymentReminderKind = (typeof PAYMENT_REMINDER_KINDS)[number];

export const DEFAULT_NOTIFICATION_TIMEZONE = 'America/Tijuana';

/** Horarios recomendados: 1 vez → 10:00; 2 veces → 10:00 y 17:00. */
export const RECOMMENDED_SEND_TIMES: Record<1 | 2, string[]> = {
  1: ['10:00'],
  2: ['10:00', '17:00'],
};

export interface PaymentReminderConfig {
  kinds: PaymentReminderKind[];
  min_days_overdue: number;
  repeat_every_days: number;
}

export const DEFAULT_PAYMENT_REMINDER_CONFIG: PaymentReminderConfig = {
  kinds: ['payment', 'downpayment'],
  min_days_overdue: 1,
  repeat_every_days: 1,
};

/** Referencia con que se registra el envío en whatsapp_messages. */
export const PAYMENT_REMINDER_REFERENCE_TYPE = 'payment_reminder';

export const SMS_NOT_AVAILABLE_MESSAGE = 'El envío por SMS estará disponible próximamente.';
