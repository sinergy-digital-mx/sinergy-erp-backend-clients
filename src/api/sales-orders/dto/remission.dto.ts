import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { PosSalePaymentMethod } from '../../../entities/pos/pos-sale-payment-method.enum';

const METHODS = [
  PosSalePaymentMethod.CASH,
  PosSalePaymentMethod.TRANSFER,
  PosSalePaymentMethod.CHECK,
  PosSalePaymentMethod.CARD,
] as const;

class RemissionSelectionDto {
  @Type(() => Number)
  @IsInt()
  customer_id: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  order_ids: string[];
}

export class InvoiceRemissionsDto extends RemissionSelectionDto {
  @Matches(/^[A-Z]{1,2}\d{2}$/)
  uso_cfdi: string;

  /** PUE: se paga hoy. PPD: se paga después y lleva complemento. */
  @IsIn(['PUE', 'PPD'])
  metodo_pago: 'PUE' | 'PPD';

  /** Clave SAT; con PPD siempre es 99. */
  @IsOptional()
  @Matches(/^\d{2}$/)
  forma_pago?: string;

  /** Régimen del cliente; si se omite se usa el guardado. */
  @IsOptional()
  @Matches(/^\d{3}$/)
  regimen_fiscal?: string;
}

export class PayRemissionsDto extends RemissionSelectionDto {
  /** Omitido: liquida todo. Si es menos, paga primero las más viejas. */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount?: number;

  @IsIn(METHODS)
  payment_method: (typeof METHODS)[number];

  @IsDateString()
  payment_date: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  reference_number?: string;

  /** Saldo que veía quien cobra: si ya cambió, se rechaza (evita cobrar dos veces). */
  @IsNumber()
  expected_pending: number;
}
