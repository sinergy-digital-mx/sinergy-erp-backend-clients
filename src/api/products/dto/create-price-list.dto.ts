import {
  IsNotEmpty,
  IsString,
  IsOptional,
  Length,
  IsInt,
  IsBoolean,
  IsNumber,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

function optionalNumber(value: unknown): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(String(value).trim().replace(',', '.'));
  return parsed;
}

export class CreatePriceListDto {
  @ApiProperty({ example: 'Precio Comercial', description: 'Nombre de la lista de precios' })
  @IsNotEmpty()
  @IsString()
  @Length(1, 255)
  name: string;

  @ApiPropertyOptional({ example: 1, description: 'Posición de la lista (L1, L2…). Vacío = al final. Al cambiarlo, las demás se recorren.', nullable: true })
  @IsOptional()
  @Transform(({ value }) => optionalNumber(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsInt()
  @Min(1)
  @Max(9999)
  list_number?: number | null;

  @ApiPropertyOptional({ example: 18, description: 'Porcentaje de margen sobre el costo promedio.', nullable: true })
  @IsOptional()
  @Transform(({ value }) => optionalNumber(value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(-100)
  @Max(999.99)
  margin_percent?: number | null;

  @ApiPropertyOptional({ example: 'Precios para clientes comerciales', description: 'Descripción' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Precio de referencia de los márgenes. No cambia ventas ni punto de venta.',
  })
  @IsOptional()
  @IsBoolean()
  is_margin_default?: boolean;

  @ApiPropertyOptional({
    description:
      'Razón social de la lista. Vacío = todas. Con el submódulo «Listas por razón social» es obligatoria al crear.',
    nullable: true,
  })
  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  fiscal_configuration_id?: string | null;

  @ApiPropertyOptional({
    description: 'Sucursal de la lista. Vacío = todas. Solo con el submódulo «Listas por sucursal».',
    nullable: true,
  })
  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  billing_branch_id?: string | null;
}

export class DuplicatePriceListDto {
  @ApiProperty({ description: 'Nombre de la lista nueva (único en la organización).' })
  @IsNotEmpty()
  @IsString()
  @Length(1, 255)
  name: string;

  @ApiPropertyOptional({ description: 'Razón social de la copia. Vacío = todas.', nullable: true })
  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  fiscal_configuration_id?: string | null;

  @ApiPropertyOptional({
    description: 'Sucursal de la lista. Vacío = todas. Solo con el submódulo «Listas por sucursal».',
    nullable: true,
  })
  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  billing_branch_id?: string | null;
}
