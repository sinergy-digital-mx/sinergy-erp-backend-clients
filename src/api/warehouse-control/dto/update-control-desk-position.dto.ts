import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { IsIn } from 'class-validator';

export class UpdateControlDeskPositionDto {
  @IsOptional()
  @IsString()
  @MaxLength(20)
  code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  row?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  col?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sort_order?: number;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  /** `assembly` = tarima de armado; `storage` = resguardo de pedidos armados. */
  @IsOptional()
  @IsIn(['assembly', 'storage'])
  kind?: 'assembly' | 'storage';
}
