import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  InventoryAdjustmentLineType,
  InventoryAdjustmentReason,
  InventoryAdjustmentStatus,
} from '../../../entities/inventory/inventory-adjustment.enums';

export class CreateInventoryAdjustmentDto {
  @ApiProperty({ description: 'Almacén donde entra (y del que sale en reclasificación) la existencia' })
  @IsUUID()
  warehouse_id: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class UpdateInventoryAdjustmentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;
}

export class InventoryAdjustmentLineDto {
  @ApiProperty({ enum: InventoryAdjustmentLineType })
  @IsEnum(InventoryAdjustmentLineType)
  line_type: InventoryAdjustmentLineType;

  @ApiProperty({ enum: InventoryAdjustmentReason })
  @IsEnum(InventoryAdjustmentReason)
  reason: InventoryAdjustmentReason;

  @ApiPropertyOptional({ description: 'Obligatoria si el motivo es "other"' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;

  @ApiPropertyOptional({ description: 'Reclasificación: lote del que sale la existencia' })
  @IsOptional()
  @IsUUID()
  source_batch_id?: string | null;

  @ApiPropertyOptional({ description: 'Reclasificación: cantidad que sale del lote origen (en su unidad)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  source_quantity?: number | null;

  @ApiProperty({ description: 'Producto que entra' })
  @IsUUID()
  product_id: string;

  @ApiPropertyOptional({ description: 'Unidad que entra (catálogo). Por omisión, la unidad base del producto' })
  @IsOptional()
  @IsUUID()
  uom_id?: string | null;

  @ApiProperty({ description: 'Cantidad que entra' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  quantity: number;

  @ApiPropertyOptional({ description: 'Entrada manual: costo unitario MXN (obligatorio)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @IsPositive()
  unit_cost_mxn?: number | null;
}

export class InventoryAdjustmentActionDto {
  @ApiPropertyOptional({ description: 'Notas de autorización o motivo de cancelación' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class RejectInventoryAdjustmentDto {
  @ApiProperty({ description: 'Motivo del rechazo' })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(1000)
  reason: string;
}

export class QueryInventoryAdjustmentDto {
  @ApiPropertyOptional({ description: 'Folio, producto o SKU' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: InventoryAdjustmentStatus })
  @IsOptional()
  @IsEnum(InventoryAdjustmentStatus)
  status?: InventoryAdjustmentStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  warehouse_id?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  billing_branch_id?: string;

  @ApiPropertyOptional({ description: 'Razón social' })
  @IsOptional()
  @IsUUID()
  fiscal_configuration_id?: string;

  @ApiPropertyOptional({ description: 'Ajustes que tocan este lote (origen o creado)' })
  @IsOptional()
  @IsUUID()
  batch_id?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  created_from?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  created_to?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class InventoryAdjustmentProductLookupDto {
  @ApiPropertyOptional({ description: 'Nombre o SKU' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class InventoryAdjustmentBatchLookupDto {
  @ApiProperty()
  @IsUUID()
  warehouse_id: string;

  @ApiPropertyOptional({ description: 'Lote, producto o SKU' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class InventoryAdjustmentSummaryQueryDto {
  @ApiPropertyOptional({ description: 'Meses hacia atrás (incluye el actual)', default: 6 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(24)
  months?: number;

  @ApiPropertyOptional({ description: 'Razón social' })
  @IsOptional()
  @IsUUID()
  fiscal_configuration_id?: string;
}

/** Tipos de imagen aceptados como evidencia. */
export const ADJUSTMENT_EVIDENCE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ADJUSTMENT_EVIDENCE_MAX_BYTES = 10 * 1024 * 1024;
