import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { STOP_DELIVERY_REASONS, STOP_DELIVERY_STATUSES } from '../../../entities/logistics/shipping-stop.entity';
import { STOP_LINE_PENDING_ACTIONS } from '../../../entities/logistics/shipping-stop-line.entity';
import type { ShippingStopLinePendingAction } from '../../../entities/logistics/shipping-stop-line.entity';
import type { StopDeliveryReason, StopDeliveryStatus } from '../../../entities/logistics/shipping-stop.entity';

export const UNIT_RETURN_LIST_STATUSES = ['pending', 'closed', 'all'] as const;
export type UnitReturnListStatus = (typeof UNIT_RETURN_LIST_STATUSES)[number];

export class QueryUnitReturnsDto {
  /** pending = en ruta / por cerrar · closed = ya regresó · all. */
  @IsOptional()
  @IsIn([...UNIT_RETURN_LIST_STATUSES])
  status?: UnitReturnListStatus;

  @IsOptional()
  @IsString()
  billing_branch_id?: string;

  @IsOptional()
  @IsString()
  driver_id?: string;

  @IsOptional()
  @IsDateString()
  date_from?: string;

  @IsOptional()
  @IsDateString()
  date_to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class QueryUnitReturnStatsDto {
  @IsOptional()
  @IsString()
  billing_branch_id?: string;
}

export class ApproveStopLineDto {
  @IsString()
  @IsNotEmpty()
  sales_order_detail_id: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  delivered_quantity: number;

  /** Regresa al inventario (buen estado). */
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  returned_good_quantity: number;

  /** Se registra como merma (mal estado). */
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  returned_damaged_quantity: number;

  /** Lo que no se entregó: redeliver = se repone en otra entrega · drop = ya no lo quiere. */
  @IsOptional()
  @IsIn([...STOP_LINE_PENDING_ACTIONS])
  pending_action?: ShippingStopLinePendingAction | null;

  /** Por qué no se entregó completo. */
  @IsOptional()
  @IsIn([...STOP_DELIVERY_REASONS])
  reason?: StopDeliveryReason | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason_notes?: string | null;
}

/** Aprobación del resultado de una orden al regresar el camión. */
export class ApproveStopDto {
  @ApiProperty({ enum: STOP_DELIVERY_STATUSES })
  @IsIn([...STOP_DELIVERY_STATUSES])
  status: StopDeliveryStatus;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => ApproveStopLineDto)
  lines?: ApproveStopLineDto[];
}

export class CloseUnitReturnDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;
}
