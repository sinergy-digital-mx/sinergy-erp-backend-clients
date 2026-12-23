import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

const GENERAL_STATUS_VALUES = [
  'Creada',
  'Reservada',
  'En Selección',
  'Lista para entrega',
  'Lista para envío',
  'Surtida',
  'Cancelada',
  'En cola',
  'En Camino',
  'En camión',
  // Resultado aprobado en Retorno de unidad.
  'Entregada',
  'Entregada parcial',
  'No entregada',
] as const;

function parseFlag(value: unknown): boolean | unknown {
  if (value === true || value === 'true' || value === '1') return true;
  if (value === false || value === 'false' || value === '0') return false;
  return value;
}

/** Acepta un status, varios (`?general_status=A&general_status=B`) o CSV. Siempre normaliza a array. */
function parseGeneralStatuses(value: unknown): string[] | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const parts = (Array.isArray(value) ? value : String(value).split(','))
    .map((v) => String(v).trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : undefined;
}

export class QuerySalesOrderDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Transform(({ value }) => parseGeneralStatuses(value))
  @IsEnum(GENERAL_STATUS_VALUES, { each: true })
  general_status?: string[];

  @IsOptional()
  @IsEnum(['Pendiente', 'Pagado'])
  payment_status?: string;

  /** Folios: oculta las órdenes con pago Pagado. El listado general no lo envía. */
  @IsOptional()
  @Transform(({ value }) => parseFlag(value))
  @IsBoolean()
  exclude_paid?: boolean;

  /** Solo órdenes que salieron de una cotización con anticipo, o que ya tienen esa factura. */
  @IsOptional()
  @Transform(({ value }) => parseFlag(value))
  @IsBoolean()
  has_advance?: boolean;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === true || value === 'true' || value === '1') return true;
    if (value === false || value === 'false' || value === '0') return false;
    return value;
  })
  @IsBoolean()
  is_credit?: boolean;

  @IsOptional()
  @IsEnum(['POS', 'MANUAL'])
  sales_order_type?: 'POS' | 'MANUAL';

  /** Inventario, servicios o ambos. Omitir = todos. */
  @IsOptional()
  @IsEnum(['inventory', 'services', 'combined'])
  sale_scope?: 'inventory' | 'services' | 'combined';

  /** Origen del cobro. Omitir = todos. */
  @IsOptional()
  @IsEnum(['pos_cobranza', 'manual', 'mixed'])
  collection_channel?: 'pos_cobranza' | 'manual' | 'mixed';

  /** Razón social (config fiscal). Omitir o null = todas. */
  @IsOptional()
  @IsUUID()
  fiscal_configuration_id?: string;

  /** Sucursal. Omitir o null = todas las sucursales. */
  @IsOptional()
  @IsUUID()
  billing_branch_id?: string;

  @IsOptional()
  @IsNumber()
  customer_id?: number;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === true || value === 'true' || value === '1') return true;
    if (value === false || value === 'false' || value === '0') return false;
    return value;
  })
  @IsBoolean()
  with_downloads?: boolean;

  /** true = con factura vigente (propia o global); false = sin factura. */
  @IsOptional()
  @Transform(({ value }) => {
    if (value === true || value === 'true' || value === '1') return true;
    if (value === false || value === 'false' || value === '0') return false;
    return value;
  })
  @IsBoolean()
  invoiced?: boolean;

  @IsOptional()
  @IsDateString()
  created_from?: string;

  @IsOptional()
  @IsDateString()
  created_to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number = 20;

  @IsOptional()
  @IsEnum(['created_at', 'folio', 'total'])
  sort_by?: string = 'created_at';

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sort_order?: 'ASC' | 'DESC' = 'DESC';
}
