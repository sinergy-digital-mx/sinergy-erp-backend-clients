import { IsOptional, Matches } from 'class-validator';

export class PlannerWeekQueryDto {
  /** Cualquier día de la semana a consultar. Se ajusta al lunes. */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  from?: string;
}
