import { Type } from 'class-transformer';
import { IsIn, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

/** Periodos permitidos (semanas) para el consumo estimado. */
export const CONSUMPTION_PERIOD_WEEKS = [8, 12, 26] as const;
export type ConsumptionPeriodWeeks = (typeof CONSUMPTION_PERIOD_WEEKS)[number];

export class QueryCustomerConsumptionDto {
  @ApiPropertyOptional({
    default: 12,
    enum: CONSUMPTION_PERIOD_WEEKS,
    description: 'Semanas hacia atrás que se toman para el promedio (8, 12 o 26)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsIn(CONSUMPTION_PERIOD_WEEKS as unknown as number[])
  weeks?: ConsumptionPeriodWeeks = 12;
}
