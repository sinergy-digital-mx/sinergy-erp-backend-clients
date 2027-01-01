import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { STOCK_MODES, type StockMode } from '../madereria-inventory-import.constants';

export class ImportMadereriaInventoryDto {
  @ApiProperty({ description: 'ID de la razón social' })
  @IsUUID()
  fiscal_configuration_id: string;

  @ApiProperty({ description: 'ID de la sucursal' })
  @IsUUID()
  billing_branch_id: string;

  @ApiProperty({ description: 'ID del almacén destino' })
  @IsUUID()
  warehouse_id: string;

  @ApiPropertyOptional({
    enum: STOCK_MODES,
    description: 'Obligatorio si el almacén ya tiene existencia: `add` la suma, `replace` la deja en cero',
  })
  @IsOptional()
  @IsIn(STOCK_MODES)
  stock_mode?: StockMode;
}
