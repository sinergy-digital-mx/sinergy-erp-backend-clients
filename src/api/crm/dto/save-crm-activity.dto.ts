import { Type } from 'class-transformer';
import { IsInt, IsOptional } from 'class-validator';
import { CreateCustomerActivityDto } from '../../customers/dto/create-customer-activity.dto';
import { UpdateCustomerActivityDto } from '../../customers/dto/update-customer-activity.dto';

/** Nota creada desde CRM. Sin `customer_id` queda como nota general. */
export class CreateCrmActivityDto extends CreateCustomerActivityDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  customer_id?: number | null;
}

export class UpdateCrmActivityDto extends UpdateCustomerActivityDto {
  /** null quita el cliente; omitirlo lo deja igual. */
  @IsOptional()
  @IsInt()
  customer_id?: number | null;
}
