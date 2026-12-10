import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdatePosSettingsDto {
  @ApiPropertyOptional({ example: true, description: 'Pesar en el POS los productos que se pueden pesar.' })
  @IsOptional()
  @IsBoolean()
  weigh_enabled?: boolean;
}
