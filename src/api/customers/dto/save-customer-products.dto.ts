import { ArrayMaxSize, ArrayUnique, IsArray, IsUUID } from 'class-validator';

export class SaveCustomerProductsDto {
  @IsArray()
  @ArrayMaxSize(300)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  product_ids: string[];
}
