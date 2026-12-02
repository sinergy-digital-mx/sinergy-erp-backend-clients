import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class SendPaymentReceiptWhatsappDto {
  @ApiPropertyOptional({
    description: 'Teléfono de WhatsApp. Si se omite se usa el del cliente (10 dígitos → 52…).',
    example: '6641745294',
  })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string;

  @ApiPropertyOptional({
    description: 'Texto que acompaña a la imagen del recibo. Si se omite se usa el saludo por defecto (cliente, contrato, monto, fecha y razón social).',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1024)
  message?: string;
}
