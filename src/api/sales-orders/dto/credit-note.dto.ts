import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

/** Motivos que elige cobranza. El texto lo pone la pantalla. */
export const CREDIT_NOTE_REASONS = ['not_received', 'damaged', 'quantity', 'price', 'discount', 'other'] as const;
export type CreditNoteReason = (typeof CREDIT_NOTE_REASONS)[number];

export class CreditNoteLineDto {
  /** Posición del producto en la factura. */
  @IsInt()
  @Min(0)
  concept: number;

  @IsNumber()
  @IsPositive()
  quantity: number;

  /** Precio correcto sin impuestos. Si se omite, se acredita la cantidad completa. */
  @IsOptional()
  @IsNumber()
  @Min(0)
  unit_price?: number;
}

export class CreateCreditNoteDto {
  @IsUUID()
  invoice_id: string;

  /** Es lo que Almacén confirmó en el retorno. */
  @IsOptional()
  @IsBoolean()
  from_return?: boolean;

  @IsArray()
  @ArrayMaxSize(300)
  @ValidateNested({ each: true })
  @Type(() => CreditNoteLineDto)
  lines: CreditNoteLineDto[];

  @IsIn(CREDIT_NOTE_REASONS)
  reason: CreditNoteReason;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class QueryCreditNotesDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  customer_id?: number;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ResolveCreditNoteDto {
  @IsBoolean()
  approve: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
