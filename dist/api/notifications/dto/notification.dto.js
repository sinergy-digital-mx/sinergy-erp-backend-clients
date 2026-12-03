"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SendContractPaymentReminderDto = exports.QueryNotificationDeliveriesDto = exports.PreviewPaymentReminderDto = exports.UpdateNotificationRuleDto = exports.CreateNotificationRuleDto = exports.PaymentReminderConfigDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const notifications_constants_1 = require("../notifications.constants");
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
class PaymentReminderConfigDto {
    kinds;
    min_days_overdue;
    repeat_every_days;
}
exports.PaymentReminderConfigDto = PaymentReminderConfigDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1, { message: 'Elige al menos un tipo de cuota (pagos o enganche).' }),
    (0, class_validator_1.IsIn)(notifications_constants_1.PAYMENT_REMINDER_KINDS, { each: true, message: 'Tipo de cuota no válido.' }),
    __metadata("design:type", Array)
], PaymentReminderConfigDto.prototype, "kinds", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)({ message: 'Los días mínimos de atraso deben ser un número entero.' }),
    (0, class_validator_1.Min)(1, { message: 'Los días mínimos de atraso deben ser al menos 1.' }),
    (0, class_validator_1.Max)(365, { message: 'Los días mínimos de atraso no pueden pasar de 365.' }),
    __metadata("design:type", Number)
], PaymentReminderConfigDto.prototype, "min_days_overdue", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)({ message: 'Repetir cada debe ser un número entero de días.' }),
    (0, class_validator_1.Min)(1, { message: 'Repetir cada debe ser al menos 1 día.' }),
    (0, class_validator_1.Max)(90, { message: 'Repetir cada no puede pasar de 90 días.' }),
    __metadata("design:type", Number)
], PaymentReminderConfigDto.prototype, "repeat_every_days", void 0);
class CreateNotificationRuleDto {
    type;
    name;
    description;
    channels;
    enabled;
    times_per_day;
    send_times;
    timezone;
    config;
    message_template;
}
exports.CreateNotificationRuleDto = CreateNotificationRuleDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(notifications_constants_1.NOTIFICATION_TYPES, { message: 'Tipo de notificación no válido.' }),
    __metadata("design:type", String)
], CreateNotificationRuleDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsString)({ message: 'El nombre es requerido.' }),
    (0, class_validator_1.MinLength)(3, { message: 'El nombre debe tener al menos 3 caracteres.' }),
    (0, class_validator_1.MaxLength)(150, { message: 'El nombre no puede pasar de 150 caracteres.' }),
    __metadata("design:type", String)
], CreateNotificationRuleDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000, { message: 'La descripción no puede pasar de 2000 caracteres.' }),
    __metadata("design:type", Object)
], CreateNotificationRuleDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsArray)({ message: 'Elige al menos un canal.' }),
    (0, class_validator_1.ArrayMinSize)(1, { message: 'Elige al menos un canal.' }),
    (0, class_validator_1.IsIn)(notifications_constants_1.NOTIFICATION_CHANNELS, { each: true, message: 'Canal no válido.' }),
    __metadata("design:type", Array)
], CreateNotificationRuleDto.prototype, "channels", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateNotificationRuleDto.prototype, "enabled", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsIn)([1, 2], { message: 'Las veces al día deben ser 1 o 2.' }),
    __metadata("design:type", Number)
], CreateNotificationRuleDto.prototype, "times_per_day", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(2, { message: 'Máximo dos horarios al día.' }),
    (0, class_validator_1.Matches)(TIME_PATTERN, { each: true, message: 'Los horarios deben tener el formato HH:mm.' }),
    __metadata("design:type", Array)
], CreateNotificationRuleDto.prototype, "send_times", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(64),
    __metadata("design:type", String)
], CreateNotificationRuleDto.prototype, "timezone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => PaymentReminderConfigDto),
    __metadata("design:type", PaymentReminderConfigDto)
], CreateNotificationRuleDto.prototype, "config", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1024, { message: 'El mensaje no puede pasar de 1024 caracteres.' }),
    __metadata("design:type", Object)
], CreateNotificationRuleDto.prototype, "message_template", void 0);
class UpdateNotificationRuleDto {
    name;
    description;
    channels;
    enabled;
    times_per_day;
    send_times;
    timezone;
    config;
    message_template;
}
exports.UpdateNotificationRuleDto = UpdateNotificationRuleDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(3, { message: 'El nombre debe tener al menos 3 caracteres.' }),
    (0, class_validator_1.MaxLength)(150, { message: 'El nombre no puede pasar de 150 caracteres.' }),
    __metadata("design:type", String)
], UpdateNotificationRuleDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000, { message: 'La descripción no puede pasar de 2000 caracteres.' }),
    __metadata("design:type", Object)
], UpdateNotificationRuleDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1, { message: 'Elige al menos un canal.' }),
    (0, class_validator_1.IsIn)(notifications_constants_1.NOTIFICATION_CHANNELS, { each: true, message: 'Canal no válido.' }),
    __metadata("design:type", Array)
], UpdateNotificationRuleDto.prototype, "channels", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateNotificationRuleDto.prototype, "enabled", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsIn)([1, 2], { message: 'Las veces al día deben ser 1 o 2.' }),
    __metadata("design:type", Number)
], UpdateNotificationRuleDto.prototype, "times_per_day", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(2, { message: 'Máximo dos horarios al día.' }),
    (0, class_validator_1.Matches)(TIME_PATTERN, { each: true, message: 'Los horarios deben tener el formato HH:mm.' }),
    __metadata("design:type", Array)
], UpdateNotificationRuleDto.prototype, "send_times", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(64),
    __metadata("design:type", String)
], UpdateNotificationRuleDto.prototype, "timezone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => PaymentReminderConfigDto),
    __metadata("design:type", PaymentReminderConfigDto)
], UpdateNotificationRuleDto.prototype, "config", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1024, { message: 'El mensaje no puede pasar de 1024 caracteres.' }),
    __metadata("design:type", Object)
], UpdateNotificationRuleDto.prototype, "message_template", void 0);
class PreviewPaymentReminderDto {
    config;
    message_template;
    timezone;
    include_image;
}
exports.PreviewPaymentReminderDto = PreviewPaymentReminderDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => PaymentReminderConfigDto),
    __metadata("design:type", PaymentReminderConfigDto)
], PreviewPaymentReminderDto.prototype, "config", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1024),
    __metadata("design:type", Object)
], PreviewPaymentReminderDto.prototype, "message_template", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(64),
    __metadata("design:type", String)
], PreviewPaymentReminderDto.prototype, "timezone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], PreviewPaymentReminderDto.prototype, "include_image", void 0);
class QueryNotificationDeliveriesDto {
    page;
    limit;
    rule_id;
    contract_id;
    channel;
    status;
    trigger;
    search;
}
exports.QueryNotificationDeliveriesDto = QueryNotificationDeliveriesDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], QueryNotificationDeliveriesDto.prototype, "page", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], QueryNotificationDeliveriesDto.prototype, "limit", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], QueryNotificationDeliveriesDto.prototype, "rule_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], QueryNotificationDeliveriesDto.prototype, "contract_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(notifications_constants_1.NOTIFICATION_CHANNELS),
    __metadata("design:type", String)
], QueryNotificationDeliveriesDto.prototype, "channel", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(notifications_constants_1.NOTIFICATION_DELIVERY_STATUSES),
    __metadata("design:type", String)
], QueryNotificationDeliveriesDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(notifications_constants_1.NOTIFICATION_TRIGGERS),
    __metadata("design:type", String)
], QueryNotificationDeliveriesDto.prototype, "trigger", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], QueryNotificationDeliveriesDto.prototype, "search", void 0);
class SendContractPaymentReminderDto {
    channels;
    phone;
    email;
    message;
    kinds;
}
exports.SendContractPaymentReminderDto = SendContractPaymentReminderDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1, { message: 'Elige al menos un canal.' }),
    (0, class_validator_1.IsIn)(notifications_constants_1.NOTIFICATION_CHANNELS, { each: true, message: 'Canal no válido.' }),
    __metadata("design:type", Array)
], SendContractPaymentReminderDto.prototype, "channels", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(32),
    __metadata("design:type", String)
], SendContractPaymentReminderDto.prototype, "phone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(190),
    __metadata("design:type", String)
], SendContractPaymentReminderDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1024, { message: 'El mensaje no puede pasar de 1024 caracteres.' }),
    __metadata("design:type", String)
], SendContractPaymentReminderDto.prototype, "message", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsIn)(notifications_constants_1.PAYMENT_REMINDER_KINDS, { each: true }),
    __metadata("design:type", Array)
], SendContractPaymentReminderDto.prototype, "kinds", void 0);
//# sourceMappingURL=notification.dto.js.map