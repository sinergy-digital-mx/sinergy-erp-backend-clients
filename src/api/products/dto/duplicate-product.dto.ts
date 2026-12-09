import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Length } from 'class-validator';

/** PRD-03 · SKU del producto nuevo al duplicar. */
export class DuplicateProductDto {
  @ApiProperty({ example: '02005CAJA-2' })
  @IsNotEmpty()
  @IsString()
  @Length(1, 255)
  sku: string;
}
