import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export const VERSION_SHEET_FILTERS = [
  'all',
  'cost_changed',
  'cost_up',
  'cost_down',
  'price_changed',
  'no_purchase',
  'no_price',
  'cost_pending',
] as const;
export type VersionSheetFilter = (typeof VERSION_SHEET_FILTERS)[number];

export class QueryPriceListVersionsDto {
  @IsOptional()
  @IsIn(['draft', 'published', 'superseded'])
  status?: 'draft' | 'published' | 'superseded';
}

export class CreatePriceListVersionDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsDateString()
  valid_from?: string;

  @IsOptional()
  @IsDateString()
  valid_to?: string;

  /** Listas que se van a modificar en el borrador. Vacío = todas. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @IsUUID('all', { each: true })
  editable_list_ids?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class UpdatePriceListVersionDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsDateString()
  valid_from?: string | null;

  @IsOptional()
  @IsDateString()
  valid_to?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @IsUUID('all', { each: true })
  editable_list_ids?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}

/** Agregar una lista al borrador: una existente (price_list_id) o una nueva (name). */
export class AddVersionListDto {
  @IsOptional()
  @IsUUID('all')
  price_list_id?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  name?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(-100)
  @Max(999.99)
  margin_percent?: number | null;
}

/** Nombre y margen de una lista del borrador (se guardan en la lista de precios). */
export class UpdateVersionListDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  name?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(-100)
  @Max(999.99)
  margin_percent?: number | null;
}

export class QueryVersionSheetDto {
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

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsIn(VERSION_SHEET_FILTERS as unknown as string[])
  filter?: VersionSheetFilter;
}

export class VersionPriceDto {
  @IsUUID()
  price_list_id: string;

  @IsUUID()
  product_uom_id: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price: number;
}

export class VersionMarginDto {
  @IsUUID()
  price_list_id: string;

  /** Margen propio del producto en la lista; `null` = usa el de la lista. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(-100)
  @Max(999.99)
  margin_percent: number | null;
}

export class UpdateVersionRowDto {
  /** Aviso de compras para esta versión ("Posible incremento", "300/350"). */
  @IsOptional()
  @IsString()
  @MaxLength(160)
  note?: string | null;

  /** Presentación del costo ("caja") y cuántas unidades base trae (9.4). */
  @IsOptional()
  @IsString()
  @MaxLength(40)
  cost_unit?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0.0001)
  @Max(99999)
  cost_divisor?: number;

  /** Valor de la operación cuando el precio sale de otro producto (÷ 9.4). */
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0.0001)
  @Max(99999)
  source_value?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => VersionMarginDto)
  margins?: VersionMarginDto[];

  /** Costo base. `null` regresa al de la versión vigente o, si no hay, a la última compra. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  average_cost?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  cost_1?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  cost_2?: number | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(60)
  @ValidateNested({ each: true })
  @Type(() => VersionPriceDto)
  prices?: VersionPriceDto[];
}

export class ApplyMarginsDto {
  /** Listas a recalcular. Vacío = todas las editables con margen. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @IsUUID('all', { each: true })
  list_ids?: string[];

  /** Si es true, también pisa precios capturados a mano. */
  @IsOptional()
  overwrite_manual?: boolean;
}

export class PublishPriceListVersionDto {
  @IsDateString()
  valid_from: string;

  @IsOptional()
  @IsDateString()
  valid_to?: string | null;
}

export class ExportPriceListDto {
  @IsUUID()
  list_id: string;

  @IsIn(['pdf', 'xlsx'])
  format: 'pdf' | 'xlsx';
}

export class QueryRecipientsDto {
  @IsUUID()
  list_id: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

export class SendRecipientDto {
  @IsOptional()
  @IsUUID()
  customer_id?: string;

  @IsEmail()
  @MaxLength(255)
  email: string;
}

export class SendPriceListDto {
  @IsUUID()
  list_id: string;

  @IsArray()
  @ArrayMaxSize(4)
  @IsIn(['pdf', 'xlsx'], { each: true })
  formats: Array<'pdf' | 'xlsx'>;

  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => SendRecipientDto)
  recipients: SendRecipientDto[];

  @IsOptional()
  @IsString()
  @MaxLength(200)
  subject?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  message?: string;
}
