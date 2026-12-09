import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  WasteReason,
  WasteResolutionStatus,
  WasteSource,
} from '../../../entities/waste/waste.enums';

const trimOrNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

const emptyToUndefined = ({ value }: { value: unknown }) =>
  value === '' || value === null ? undefined : value;

/** Merma de un lote que ya está en inventario (o de una devolución). */
export class CreateWasteDto {
  @ApiProperty({ description: 'Lote del que sale la merma' })
  @IsUUID()
  @IsNotEmpty()
  inventory_batch_id: string;

  @ApiProperty({ description: 'Cantidad en la UOM del lote', example: 2.5 })
  @Type(() => Number)
  @IsNumber()
  @Min(0.001)
  @Max(999999.999)
  quantity: number;

  @ApiProperty({ enum: WasteReason })
  @IsEnum(WasteReason)
  reason: WasteReason;

  @ApiProperty({ enum: [WasteSource.INVENTORY, WasteSource.RETURN], required: false })
  @IsOptional()
  @IsIn([WasteSource.INVENTORY, WasteSource.RETURN])
  source?: WasteSource.INVENTORY | WasteSource.RETURN;

  @IsOptional()
  @Transform(trimOrNull)
  @IsString()
  @MaxLength(2000)
  notes?: string | null;

  @IsOptional()
  @Transform(trimOrNull)
  @IsString()
  @MaxLength(500)
  evidence_url?: string | null;

  /** Reclamar al proveedor (solo si el lote viene de una OC). */
  @IsOptional()
  @IsBoolean()
  claim_vendor?: boolean;
}

export class UpdateWasteResolutionDto {
  @ApiProperty({ enum: WasteResolutionStatus })
  @IsEnum(WasteResolutionStatus)
  resolution_status: WasteResolutionStatus;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsDateString()
  resolution_date?: string;

  @IsOptional()
  @Transform(trimOrNull)
  @IsString()
  @MaxLength(2000)
  resolution_notes?: string | null;
}

export class WasteListQueryDto {
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsDateString()
  from?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsDateString()
  to?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsEnum(WasteSource)
  source?: WasteSource;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsEnum(WasteReason)
  reason?: WasteReason;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsEnum(WasteResolutionStatus)
  resolution_status?: WasteResolutionStatus;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsUUID()
  warehouse_id?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsUUID()
  product_id?: string;

  @IsOptional()
  @Transform(trimOrNull)
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;
}

export class WasteReportQueryDto {
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsDateString()
  from?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsDateString()
  to?: string;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsUUID()
  warehouse_id?: string;
}
