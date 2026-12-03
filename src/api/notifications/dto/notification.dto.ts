import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_DELIVERY_STATUSES,
  NOTIFICATION_TRIGGERS,
  NOTIFICATION_TYPES,
  PAYMENT_REMINDER_KINDS,
} from '../notifications.constants';

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export class PaymentReminderConfigDto {
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'Elige al menos un tipo de cuota (pagos o enganche).' })
  @IsIn(PAYMENT_REMINDER_KINDS, { each: true, message: 'Tipo de cuota no válido.' })
  kinds?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Los días mínimos de atraso deben ser un número entero.' })
  @Min(1, { message: 'Los días mínimos de atraso deben ser al menos 1.' })
  @Max(365, { message: 'Los días mínimos de atraso no pueden pasar de 365.' })
  min_days_overdue?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Repetir cada debe ser un número entero de días.' })
  @Min(1, { message: 'Repetir cada debe ser al menos 1 día.' })
  @Max(90, { message: 'Repetir cada no puede pasar de 90 días.' })
  repeat_every_days?: number;
}

export class CreateNotificationRuleDto {
  @IsOptional()
  @IsIn(NOTIFICATION_TYPES, { message: 'Tipo de notificación no válido.' })
  type?: string;

  @IsString({ message: 'El nombre es requerido.' })
  @MinLength(3, { message: 'El nombre debe tener al menos 3 caracteres.' })
  @MaxLength(150, { message: 'El nombre no puede pasar de 150 caracteres.' })
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'La descripción no puede pasar de 2000 caracteres.' })
  description?: string | null;

  @IsArray({ message: 'Elige al menos un canal.' })
  @ArrayMinSize(1, { message: 'Elige al menos un canal.' })
  @IsIn(NOTIFICATION_CHANNELS, { each: true, message: 'Canal no válido.' })
  channels: string[];

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsIn([1, 2], { message: 'Las veces al día deben ser 1 o 2.' })
  times_per_day?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(2, { message: 'Máximo dos horarios al día.' })
  @Matches(TIME_PATTERN, { each: true, message: 'Los horarios deben tener el formato HH:mm.' })
  send_times?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => PaymentReminderConfigDto)
  config?: PaymentReminderConfigDto;

  @IsOptional()
  @IsString()
  @MaxLength(1024, { message: 'El mensaje no puede pasar de 1024 caracteres.' })
  message_template?: string | null;
}

export class UpdateNotificationRuleDto {
  @IsOptional()
  @IsString()
  @MinLength(3, { message: 'El nombre debe tener al menos 3 caracteres.' })
  @MaxLength(150, { message: 'El nombre no puede pasar de 150 caracteres.' })
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'La descripción no puede pasar de 2000 caracteres.' })
  description?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'Elige al menos un canal.' })
  @IsIn(NOTIFICATION_CHANNELS, { each: true, message: 'Canal no válido.' })
  channels?: string[];

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsIn([1, 2], { message: 'Las veces al día deben ser 1 o 2.' })
  times_per_day?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(2, { message: 'Máximo dos horarios al día.' })
  @Matches(TIME_PATTERN, { each: true, message: 'Los horarios deben tener el formato HH:mm.' })
  send_times?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => PaymentReminderConfigDto)
  config?: PaymentReminderConfigDto;

  @IsOptional()
  @IsString()
  @MaxLength(1024, { message: 'El mensaje no puede pasar de 1024 caracteres.' })
  message_template?: string | null;
}

/** Vista previa con la configuración del editor (aún sin guardar). */
export class PreviewPaymentReminderDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => PaymentReminderConfigDto)
  config?: PaymentReminderConfigDto;

  @IsOptional()
  @IsString()
  @MaxLength(1024)
  message_template?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;

  @IsOptional()
  @IsBoolean()
  include_image?: boolean;
}

export class QueryNotificationDeliveriesDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsString()
  rule_id?: string;

  @IsOptional()
  @IsString()
  contract_id?: string;

  @IsOptional()
  @IsIn(NOTIFICATION_CHANNELS)
  channel?: string;

  @IsOptional()
  @IsIn(NOTIFICATION_DELIVERY_STATUSES)
  status?: string;

  @IsOptional()
  @IsIn(NOTIFICATION_TRIGGERS)
  trigger?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class SendContractPaymentReminderDto {
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'Elige al menos un canal.' })
  @IsIn(NOTIFICATION_CHANNELS, { each: true, message: 'Canal no válido.' })
  channels?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(190)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1024, { message: 'El mensaje no puede pasar de 1024 caracteres.' })
  message?: string;

  @IsOptional()
  @IsArray()
  @IsIn(PAYMENT_REMINDER_KINDS, { each: true })
  kinds?: string[];
}
