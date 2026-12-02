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
    description: 'Texto que acompaña al PDF. Si se omite se usa "Recibo de pago #N · contrato · monto".',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1024)
  message?: string;
}
