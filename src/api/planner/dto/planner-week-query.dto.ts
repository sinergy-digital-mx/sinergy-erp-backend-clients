import { IsOptional, IsUUID, Matches } from 'class-validator';

export class PlannerWeekQueryDto {
  /** Cualquier día de la semana a consultar. Se ajusta al lunes. */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  from?: string;

  /** Sucursal: solo órdenes y envíos de esa sucursal. */
  @IsOptional()
  @IsUUID()
  billing_branch_id?: string;
}
