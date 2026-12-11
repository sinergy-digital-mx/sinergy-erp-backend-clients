import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsDateString, IsOptional, IsString, IsUUID, ValidateNested } from 'class-validator';

/** Decisión del verificador por producto con faltante. */
export class ShortageDecisionDto {
  @IsUUID()
  sales_order_detail_id: string;

  /** true: todo ese producto se va en la otra orden (no se entrega lo que sí salió). */
  @IsOptional()
  @IsBoolean()
  move_all?: boolean;
}

export class CorroborateSalesOrderDto {
  @IsOptional()
  @IsString()
  notes?: string;

  /** Faltantes (con «Faltantes en otra orden» encendido): qué se entrega ahora y qué pasa a la otra orden. */
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ShortageDecisionDto)
  shortages?: ShortageDecisionDto[];

  /** Fecha de entrega de la orden por faltante («AAAA-MM-DD»). */
  @IsOptional()
  @IsDateString()
  backorder_date?: string;
}
