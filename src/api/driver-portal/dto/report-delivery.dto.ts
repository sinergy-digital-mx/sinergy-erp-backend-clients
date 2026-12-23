import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  STOP_DELIVERY_REASONS,
  STOP_DELIVERY_STATUSES,
} from '../../../entities/logistics/shipping-stop.entity';
import type {
  StopDeliveryReason,
  StopDeliveryStatus,
} from '../../../entities/logistics/shipping-stop.entity';

export class ReportDeliveryLineDto {
  @IsString()
  @IsNotEmpty()
  sales_order_detail_id: string;

  /** Cantidad entregada en la unidad de venta de la línea. Lo demás regresa en el camión. */
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  delivered_quantity: number;

  /** Por qué no se entregó completo este producto. */
  @IsOptional()
  @IsIn([...STOP_DELIVERY_REASONS])
  reason?: StopDeliveryReason | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  notes?: string | null;
}

/**
 * Pre-reporte del chofer. Va como JSON en el campo `payload` del multipart
 * (junto con los archivos `photo` y `signature`).
 */
export class ReportDeliveryDto {
  @ApiProperty({ enum: STOP_DELIVERY_STATUSES })
  @IsIn([...STOP_DELIVERY_STATUSES])
  status: StopDeliveryStatus;

  @ApiProperty({ enum: STOP_DELIVERY_REASONS, required: false })
  @IsOptional()
  @IsIn([...STOP_DELIVERY_REASONS])
  reason?: StopDeliveryReason | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;

  /** Quién recibió la mercancía. */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  receiver_name?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => ReportDeliveryLineDto)
  lines?: ReportDeliveryLineDto[];
}
