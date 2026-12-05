import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsUUID,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';

export class PlannerPlacementItemDto {
  @IsUUID()
  sales_order_id: string;

  /** Null regresa la orden a la bandeja. No toca la fecha tentativa. */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  planned_date?: string | null;

  @IsInt()
  @Min(0)
  sort_order: number;

  /** Envío planeado del día. Null = suelta en el día. Si viene, el día es el del envío. */
  @IsOptional()
  @IsUUID()
  planner_shipment_id?: string | null;
}

export class UpdatePlannerPlacementsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(1000)
  @ValidateNested({ each: true })
  @Type(() => PlannerPlacementItemDto)
  placements: PlannerPlacementItemDto[];
}
