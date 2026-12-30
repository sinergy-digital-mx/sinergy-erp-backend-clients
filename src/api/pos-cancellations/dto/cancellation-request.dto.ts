import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

/** Venta (orden) o anticipo (cotización) que se quiere cancelar: va uno de los dos. */
export class CancellationTargetDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  sales_order_id?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  quotation_id?: string;
}

export class CreateCancellationRequestDto extends CancellationTargetDto {
  @ApiPropertyOptional({ example: 'El cliente ya no lo quiere' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class RejectCancellationRequestDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
