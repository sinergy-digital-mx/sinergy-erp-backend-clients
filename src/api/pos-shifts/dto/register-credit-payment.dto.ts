import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { PosSalePaymentMethod } from '../../../entities/pos/pos-sale-payment-method.enum';

const CREDIT_PAYMENT_METHODS = [
  PosSalePaymentMethod.CASH,
  PosSalePaymentMethod.CARD,
  PosSalePaymentMethod.TRANSFER,
  PosSalePaymentMethod.CHECK,
] as const;

export class CreditPaymentAllocationDto {
  @ApiProperty()
  @IsUUID()
  sales_order_id: string;

  @ApiProperty({ example: 500, description: 'En la moneda en que se recibe el pago' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;
}

export class RegisterCreditPaymentDto {
  @ApiProperty({ description: 'Id único del intento: repetirlo regresa el mismo cobro' })
  @IsUUID()
  request_id: string;

  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  customer_id: number;

  @ApiProperty({ enum: CREDIT_PAYMENT_METHODS })
  @IsIn(CREDIT_PAYMENT_METHODS)
  payment_method: (typeof CREDIT_PAYMENT_METHODS)[number];

  @ApiProperty({ enum: ['MXN', 'USD'] })
  @IsIn(['MXN', 'USD'])
  currency: 'MXN' | 'USD';

  @ApiPropertyOptional({ description: 'Obligatoria en transferencia y cheque' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  reference_number?: string;

  @ApiProperty({ type: [CreditPaymentAllocationDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => CreditPaymentAllocationDto)
  allocations: CreditPaymentAllocationDto[];

  @ApiPropertyOptional({ description: 'Tipo de cambio del día con el que se calculó el pago; si ya cambió, se rechaza' })
  @IsOptional()
  @IsNumber()
  exchange_rate?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  billing_branch_id?: string;

  @ApiPropertyOptional({ description: 'Persona que cobra, ya validada con su código' })
  @IsOptional()
  @IsUUID()
  collected_by_user_id?: string;
}
