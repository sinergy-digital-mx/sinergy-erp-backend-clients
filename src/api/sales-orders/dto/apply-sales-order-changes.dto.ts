import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { CreateSalesOrderLineItemDto } from './create-sales-order.dto';
import { UpdateSalesOrderLineItemDto } from './update-sales-order-line-item.dto';

export class ChangedSalesOrderLineDto extends UpdateSalesOrderLineItemDto {
  @IsUUID()
  id: string;
}

export class ChangeNoticeGroupDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  id: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;
}

/**
 * Cambios de una orden desde la ventana completa. Solo viaja lo que cambió: así no se pisa lo que
 * Mesa de Control pesó mientras la ventana estaba abierta.
 */
export class ApplySalesOrderChangesDto {
  /** Cliente correcto cuando la orden se capturó en otro. Solo sin pagos, factura, remisión ni envío. */
  @IsOptional()
  @IsInt()
  @Min(1)
  customer_id?: number;

  /** Con qué sale: factura o remisión (solo empresas con Facturación antes de salir). */
  @IsOptional()
  @IsIn(['invoice', 'remission', null])
  delivery_document?: 'invoice' | 'remission' | null;

  /** Cómo se cobra: efectivo al chofer, transferencia o crédito. */
  @IsOptional()
  @IsIn(['cash', 'transfer', 'credit', null])
  delivery_payment?: 'cash' | 'transfer' | 'credit' | null;

  @IsOptional()
  @IsDateString()
  expected_delivery_date?: string;

  @ApiPropertyOptional({ description: 'Hora de entrega HH:mm. Vacío o null la quita.', nullable: true })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? null : value))
  @ValidateIf((_, value) => value !== null)
  @Matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, { message: 'La hora de entrega no es válida.' })
  expected_delivery_time?: string | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(5000)
  notes?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => CreateSalesOrderLineItemDto)
  added?: CreateSalesOrderLineItemDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => ChangedSalesOrderLineDto)
  updated?: ChangedSalesOrderLineDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(500)
  @IsUUID(undefined, { each: true })
  removed?: string[];

  /** Grupo de WhatsApp que recibe el resumen del cambio. */
  @IsOptional()
  @ValidateNested()
  @Type(() => ChangeNoticeGroupDto)
  notify_group?: ChangeNoticeGroupDto;
}
