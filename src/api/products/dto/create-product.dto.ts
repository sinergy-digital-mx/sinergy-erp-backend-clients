import { IsNotEmpty, IsString, IsOptional, IsUUID, Length, IsEnum, ValidateIf, IsBoolean, IsArray, ArrayMaxSize, IsNumber, IsPositive, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProductItemKind } from '../../../entities/products/product-item-kind.enum';

export class CreateProductDto {
  @ApiProperty({ example: 'PROD-001', description: 'SKU único. En servicio se puede omitir y se genera.' })
  @ValidateIf((dto: CreateProductDto) => dto.item_kind !== ProductItemKind.Service || !!dto.sku)
  @IsNotEmpty()
  @IsString()
  @Length(1, 255)
  sku?: string;

  @ApiPropertyOptional({
    example: 'EXT-ERP-001',
    description: 'SKU externo del producto en sistemas de terceros',
  })
  @IsOptional()
  @IsString()
  @Length(1, 255)
  external_sku?: string;

  @ApiProperty({ example: 'Producto de ejemplo', description: 'Nombre del producto' })
  @IsNotEmpty()
  @IsString()
  @Length(1, 255)
  name: string;

  @ApiPropertyOptional({ example: 'Descripción detallada del producto', description: 'Descripción' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: '31201610', description: 'Clave de producto o servicio SAT (c_ClaveProdServ)' })
  @IsOptional()
  @IsString()
  @Length(1, 8)
  sat_clave?: string;

  /** Alias de `sat_clave`. El modal de producto usa `sat_code`. */
  @ApiPropertyOptional({ example: '31201610', description: 'Alias de sat_clave' })
  @IsOptional()
  @IsString()
  @Length(1, 8)
  sat_code?: string;

  @ApiPropertyOptional({ example: 'uuid-category', description: 'ID de la categoría' })
  @IsOptional()
  @IsUUID()
  category_id?: string;

  @ApiPropertyOptional({ example: 'uuid-subcategory', description: 'ID de la subcategoría' })
  @IsOptional()
  @IsUUID()
  subcategory_id?: string;

  @ApiPropertyOptional({ enum: ProductItemKind, default: ProductItemKind.Goods })
  @IsOptional()
  @IsEnum(ProductItemKind)
  item_kind?: ProductItemKind;

  @ApiPropertyOptional({ example: false, description: 'Sobre pedido: se compra cuando el cliente lo pide; avisa a Compras al cotizarlo' })
  @IsOptional()
  @IsBoolean()
  is_special_order?: boolean;

  @ApiPropertyOptional({ example: 'Aguacate Hass', description: 'Descripción en la factura. Vacía = nombre del producto', nullable: true })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @Length(0, 1000)
  invoice_description?: string | null;

  @ApiPropertyOptional({
    example: 'uuid-uom-catalog',
    description: 'UOM base del catálogo. Si se envía, se crea en la misma transacción.',
  })
  @IsOptional()
  @IsUUID()
  base_uom_catalog_id?: string;

  @ApiPropertyOptional({ example: true, description: 'Se vende por medida: el POS pide la medida y cobra precio × medida.' })
  @IsOptional()
  @IsBoolean()
  sells_by_measure?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Se pesa en el punto de venta: al agregarlo en kilos el POS abre "Pesar".' })
  @IsOptional()
  @IsBoolean()
  sells_by_weight?: boolean;

  @ApiPropertyOptional({ example: [2, 4, 6, 12], description: 'Medidas habilitadas, en la unidad base del producto.' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(60)
  @IsNumber({ maxDecimalPlaces: 3 }, { each: true })
  @IsPositive({ each: true })
  measure_options?: number[];

  @ApiPropertyOptional({ example: 25, nullable: true, description: 'Margen objetivo (%) sobre el costo promedio. null = sin definir.' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1000)
  target_margin_percent?: number | null;

  /** Alias de `base_uom_catalog_id` (modal de producto). */
  @ApiPropertyOptional({ example: 'uuid-uom-catalog' })
  @IsOptional()
  @IsUUID()
  base_uom_id?: string;
}
