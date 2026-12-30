import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdatePosSettingsDto {
  @ApiPropertyOptional({ example: true, description: 'Pesar en el POS los productos que se pueden pesar.' })
  @IsOptional()
  @IsBoolean()
  weigh_enabled?: boolean;

  @ApiPropertyOptional({ example: false, description: 'Solo un gerente cancela ventas y anticipos; los demás lo solicitan.' })
  @IsOptional()
  @IsBoolean()
  cancel_needs_approval?: boolean;
}
