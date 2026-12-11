import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsUUID, ValidateNested } from 'class-validator';

export class ManualCajaItemDto {
  @IsUUID()
  fiscal_configuration_id: string;

  @IsBoolean()
  manual_orders_to_caja: boolean;
}

export class UpdateManualCajaSettingsDto {
  @ApiProperty({
    description: 'Por razón social: si las órdenes manuales pasan por caja (Contabilidad · punto de venta).',
    type: [ManualCajaItemDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ManualCajaItemDto)
  items: ManualCajaItemDto[];
}
