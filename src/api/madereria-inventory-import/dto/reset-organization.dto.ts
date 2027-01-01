import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsString, MaxLength } from 'class-validator';

export class ResetOrganizationDto {
  @ApiProperty({ description: 'Palabra escrita por el usuario para confirmar' })
  @IsString()
  @MaxLength(20)
  confirmation: string;

  @ApiProperty({ description: 'Borrar también cotizaciones, anticipos y cortes de caja' })
  @IsBoolean()
  include_quotations: boolean;
}
