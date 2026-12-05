import { IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

export class CreatePlannerShipmentDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  planned_date: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string | null;

  @IsOptional()
  @IsUUID()
  truck_id?: string | null;

  @IsOptional()
  @IsUUID()
  driver_id?: string | null;

  @IsOptional()
  @IsUUID()
  billing_branch_id?: string | null;
}

export class UpdatePlannerShipmentDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  planned_date?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string | null;

  @IsOptional()
  @IsUUID()
  truck_id?: string | null;

  @IsOptional()
  @IsUUID()
  driver_id?: string | null;
}
