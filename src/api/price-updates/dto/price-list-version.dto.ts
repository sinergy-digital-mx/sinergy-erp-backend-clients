import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsNumber,
  IsNumberString,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { TIME_PATTERN } from '../utils/effective-date.util';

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

  /** Hora de Tijuana (HH:mm) en que entra en vigor. */
  @IsOptional()
  @Matches(TIME_PATTERN, { message: 'La hora debe ser HH:mm.' })
  valid_from_time?: string | null;

  @IsOptional()
  @IsDateString()
  valid_to?: string;

  /** Listas del borrador. Ninguna puede estar en otro borrador. */
  @IsArray()
  @ArrayMinSize(1, { message: 'Elige al menos una lista.' })
  @ArrayMaxSize(200)
  @IsUUID('all', { each: true })
  editable_list_ids: string[];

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

  /** Hora de Tijuana (HH:mm) en que entra en vigor. */
  @IsOptional()
  @Matches(TIME_PATTERN, { message: 'La hora debe ser HH:mm.' })
  valid_from_time?: string | null;

  @IsOptional()
  @IsDateString()
  valid_to?: string | null;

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

export class QueryVersionProductsDto {
  @IsString()
  @MaxLength(120)
  search: string;
}

export class AddVersionProductDto {
  @IsUUID('all')
  product_id: string;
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

  /** Hora de Tijuana (HH:mm) en que entra en vigor. */
  @IsOptional()
  @Matches(TIME_PATTERN, { message: 'La hora debe ser HH:mm.' })
  valid_from_time?: string | null;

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

/** Archivo de una lista con los precios en uso. */
export class ExportCurrentListDto {
  @IsIn(['pdf', 'xlsx'])
  format: 'pdf' | 'xlsx';

  /** Cliente cuyo formato se usa; sin él, el general de la lista. */
  @IsOptional()
  @IsNumberString({ no_symbols: true })
  customer_id?: string;
}

export class QueryFormatDto {
  @IsOptional()
  @IsNumberString({ no_symbols: true })
  customer_id?: string;
}

/** Mensaje a la IA sobre el formato (multipart: también `files`). `layout` es el formato en pantalla, en JSON. */
export class FormatTurnDto extends QueryFormatDto {
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  message?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100000)
  history?: string;

  @IsOptional()
  @IsString()
  @MaxLength(600000)
  layout?: string;
}

/** Guardar el formato (multipart: también `sample`). */
export class SaveFormatDto extends QueryFormatDto {
  @IsString()
  @MaxLength(600000)
  layout: string;

  @IsOptional()
  @IsString()
  @MaxLength(20000)
  instructions?: string;
}

export class PreviewFormatDto extends QueryFormatDto {
  @IsOptional()
  @IsObject()
  layout?: Record<string, unknown>;
}

export class RenderFormatDto extends PreviewFormatDto {
  @IsIn(['pdf', 'xlsx'])
  format: 'pdf' | 'xlsx';
}

export class QueryRecipientsDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

export class SendRecipientDto {
  /** Los clientes llevan id numérico. */
  @IsOptional()
  @IsNumberString({ no_symbols: true })
  customer_id?: string;

  @IsEmail()
  @MaxLength(255)
  email: string;
}

export class SendPriceListDto {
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
