import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export const PURCHASE_COST_FILTERS = ['all', 'recent', 'up', 'down', 'missing'] as const;
export type PurchaseCostFilter = (typeof PURCHASE_COST_FILTERS)[number];

export class QueryPurchaseCostsDto {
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

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsIn(PURCHASE_COST_FILTERS as unknown as string[])
  filter?: PurchaseCostFilter;
}

export class SavePurchaseCostDto {
  /** Costo por presentación (la caja, la docena, el kilo). */
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0.0001)
  @Max(99999999)
  cost: number;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  note?: string | null;
}
