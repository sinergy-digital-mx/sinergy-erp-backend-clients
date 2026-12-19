import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsBoolean, IsIn, IsOptional, ValidateNested } from 'class-validator';
import { CreateQuotationLineItemDto } from './create-quotation.dto';

export class CloseAdvanceQuotationDto {
  @ApiProperty({ type: [CreateQuotationLineItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateQuotationLineItemDto)
  line_items: CreateQuotationLineItemDto[];

  @ApiPropertyOptional({ enum: ['demo', 'production'] })
  @IsOptional()
  @IsIn(['demo', 'production'])
  environment?: 'demo' | 'production';

  @ApiPropertyOptional({ description: 'La venta se genera desde Punto de venta (permitido aunque la razón social tenga anticipos solo en POS).' })
  @IsOptional()
  @IsBoolean()
  from_pos?: boolean;
}
