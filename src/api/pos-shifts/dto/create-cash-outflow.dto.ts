import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsString, MaxLength, Min, MinLength } from 'class-validator';

/** Salida de dinero de la caja: Gasto o Vale, con comentario. */
export class CreateCashOutflowDto {
  @ApiProperty({ enum: ['MXN', 'USD'] })
  @IsEnum(['MXN', 'USD'])
  currency: 'MXN' | 'USD';

  @ApiProperty({ example: 250 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;

  @ApiProperty({ enum: ['expense', 'voucher'], description: 'expense = Gasto, voucher = Vale' })
  @IsEnum(['expense', 'voucher'])
  reason: 'expense' | 'voucher';

  @ApiProperty({ example: 'Garrafones de agua' })
  @IsString()
  @MinLength(3, { message: 'Escribe un comentario (para qué fue el dinero).' })
  @MaxLength(500)
  comment: string;
}
