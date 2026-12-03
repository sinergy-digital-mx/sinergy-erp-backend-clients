"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SMS_NOT_AVAILABLE_MESSAGE = exports.PAYMENT_REMINDER_REFERENCE_TYPE = exports.DEFAULT_PAYMENT_REMINDER_CONFIG = exports.RECOMMENDED_SEND_TIMES = exports.DEFAULT_NOTIFICATION_TIMEZONE = exports.PAYMENT_REMINDER_KINDS = exports.NOTIFICATION_TRIGGERS = exports.NOTIFICATION_DELIVERY_STATUSES = exports.NOTIFICATION_CHANNELS = exports.NOTIFICATION_TYPES = exports.NOTIFICATIONS_ENTITY_CODE = exports.NOTIFICATIONS_MODULE_CODE = void 0;
exports.NOTIFICATIONS_MODULE_CODE = 'notifications';
exports.NOTIFICATIONS_ENTITY_CODE = 'notifications';
exports.NOTIFICATION_TYPES = ['payment_reminder'];
exports.NOTIFICATION_CHANNELS = ['whatsapp', 'email', 'sms'];
exports.NOTIFICATION_DELIVERY_STATUSES = ['sent', 'queued', 'failed', 'skipped'];
exports.NOTIFICATION_TRIGGERS = ['scheduled', 'manual'];
exports.PAYMENT_REMINDER_KINDS = ['payment', 'downpayment'];
exports.DEFAULT_NOTIFICATION_TIMEZONE = 'America/Tijuana';
exports.RECOMMENDED_SEND_TIMES = {
    1: ['10:00'],
    2: ['10:00', '17:00'],
};
exports.DEFAULT_PAYMENT_REMINDER_CONFIG = {
    kinds: ['payment', 'downpayment'],
    min_days_overdue: 1,
    repeat_every_days: 1,
};
exports.PAYMENT_REMINDER_REFERENCE_TYPE = 'payment_reminder';
exports.SMS_NOT_AVAILABLE_MESSAGE = 'El envío por SMS estará disponible próximamente.';
//# sourceMappingURL=notifications.constants.js.map