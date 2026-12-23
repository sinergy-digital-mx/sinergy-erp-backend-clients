import { Type } from 'class-transformer';
import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import type { OrderConfirmationDocument } from '../utils/order-confirmation.util';

export class ConfirmationWhatsappDto {
  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string;

  /** Si viene, se ignora el teléfono. */
  @IsOptional()
  @IsString()
  @MaxLength(80)
  group_id?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  group_name?: string;
}

export class ConfirmationEmailDto {
  @IsEmail({}, { message: 'El correo no es válido' })
  @MaxLength(255)
  to: string;
}

/** Uno o los dos canales. */
export class SendOrderConfirmationDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => ConfirmationWhatsappDto)
  whatsapp?: ConfirmationWhatsappDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ConfirmationEmailDto)
  email?: ConfirmationEmailDto;

  /** Omitido: factura si está timbrada; si no, remisión u orden según el cliente. */
  @IsOptional()
  @IsIn(['invoice', 'remission', 'order'])
  document?: OrderConfirmationDocument;

  /** Guarda el destino en el cliente para la próxima vez. */
  @IsOptional()
  @IsBoolean()
  remember?: boolean;
}
