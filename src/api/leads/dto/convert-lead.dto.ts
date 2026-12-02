import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';

export class ConvertLeadDto {
    @ApiProperty({ enum: ['new', 'existing'], description: 'new crea el cliente; existing lo liga a uno ya registrado' })
    @IsIn(['new', 'existing'])
    mode: 'new' | 'existing';

    @ApiProperty({ required: false, description: 'Cliente existente. Obligatorio cuando mode es existing' })
    @IsOptional()
    @IsInt()
    @Min(1)
    customer_id?: number;
}
