import { CreateCustomerActivityDto } from '../../customers/dto/create-customer-activity.dto';
import { UpdateCustomerActivityDto } from '../../customers/dto/update-customer-activity.dto';
export declare class CreateCrmActivityDto extends CreateCustomerActivityDto {
    customer_id?: number | null;
}
export declare class UpdateCrmActivityDto extends UpdateCustomerActivityDto {
    customer_id?: number | null;
}
