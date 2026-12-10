import { IsOptional, IsString, IsInt, Min, IsUUID, IsBoolean, IsEnum } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ProductItemKind } from '../../../entities/products/product-item-kind.enum';

export class QueryProductDto {
  @ApiPropertyOptional({ example: 1, description: 'Número de página' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 20, description: 'Registros por página (máx. 100)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;

  @ApiPropertyOptional({
    example: 'manzana',
    description: 'Buscar por nombre, SKU o SKU externo (coincidencia parcial)',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 'PROD', description: 'Buscar por SKU' })
  @IsOptional()
  @IsString()
  sku?: string;

  @ApiPropertyOptional({ example: 'EXT-ERP', description: 'Buscar por SKU externo' })
  @IsOptional()
  @IsString()
  external_sku?: string;

  @ApiPropertyOptional({ example: 'Producto', description: 'Buscar por nombre' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 'uuid-category', description: 'Filtrar por categoría' })
  @IsOptional()
  @IsUUID()
  category_id?: string;

  @ApiPropertyOptional({ example: 'uuid-subcategory', description: 'Filtrar por subcategoría' })
  @IsOptional()
  @IsUUID()
  subcategory_id?: string;

  @ApiPropertyOptional({ example: true, description: 'Filtrar por estado activo/inactivo' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  is_active?: boolean;

  @ApiPropertyOptional({ enum: ProductItemKind, description: 'Filtrar por producto o servicio' })
  @IsOptional()
  @IsEnum(ProductItemKind)
  item_kind?: ProductItemKind;

  /**
   * Báscula del punto de venta: `yes` = se puede pesar; `no` = tiene unidad de kilo pero no se pesa.
   * Los productos sin unidad de kilo nunca se pesan y no entran en `no`.
   */
  @ApiPropertyOptional({ enum: ['yes', 'no'], description: 'Filtrar por "se puede pesar"' })
  @IsOptional()
  @IsEnum({ yes: 'yes', no: 'no' })
  weigh?: 'yes' | 'no';
}
