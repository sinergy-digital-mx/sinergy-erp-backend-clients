import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class FreightTierDto {
  @ApiProperty({ example: 2, description: 'Desde cuántas piezas aplica.' })
  @IsInt()
  @IsPositive()
  pieces: number;

  @ApiProperty({ example: 1066.27, description: 'Flete por pieza, con IVA incluido.' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  price: number;
}

export class SaveFreightListDto {
  @ApiProperty({ example: 'Cubiertas B.C.N. 2026' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @ApiProperty({ type: [FreightTierDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => FreightTierDto)
  tiers: FreightTierDto[];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class AssignFreightListDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @IsUUID(undefined, { each: true })
  product_ids: string[];

  @ApiProperty({ nullable: true, description: 'null = quitar el flete a esos productos.' })
  @ValidateIf((dto: AssignFreightListDto) => dto.freight_list_id !== null)
  @IsUUID()
  freight_list_id: string | null;
}
