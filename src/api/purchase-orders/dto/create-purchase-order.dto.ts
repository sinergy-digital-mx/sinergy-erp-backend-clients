import {
  IsUUID,
  IsNotEmpty,
  IsDateString,
  IsEnum,
  IsString,
  IsOptional,
  IsArray,
  ArrayMinSize,
  ValidateNested,
  IsNumber,
  Min,
  Max,
  MaxLength,
  ArrayMaxSize,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateLineItemDto {
  @IsUUID()
  @IsNotEmpty()
  product_id: string;

  @IsUUID()
  @IsNotEmpty()
  uom_id: string;

  @IsNumber()
  @Min(0.001)
  quantity: number;

  /** Costo unitario sin impuestos. Hasta 4 decimales (p. ej. 2.215). */
  @IsNumber()
  @Min(0)
  unit_total: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  iva_percentage?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  iva_unit?: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  ieps_percentage?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  ieps_unit?: number;

  /** Moneda de esta línea. Debe coincidir con el costo de proveedor o con el resto de la OC. */
  @IsEnum(['MXN', 'USD'])
  @IsOptional()
  currency?: 'MXN' | 'USD';

  @IsString()
  @MaxLength(500)
  @IsOptional()
  notes?: string;
}

export class CreatePurchaseOrderDto {
  @IsUUID()
  @IsNotEmpty()
  fiscal_configuration_id: string;

  /** Sucursal de la razón. Obligatoria si no se manda almacén. */
  @IsUUID()
  @IsOptional()
  billing_branch_id?: string;

  /** Ya no se pide: el almacén se elige por artículo en la recepción. Se acepta por compatibilidad. */
  @IsUUID()
  @IsOptional()
  warehouse_id?: string;

  @IsUUID()
  @IsNotEmpty()
  vendor_id: string;

  @IsDateString()
  @IsNotEmpty()
  expected_delivery_date: string;

  @IsEnum(['Pendiente', 'Pagado'])
  @IsOptional()
  payment_status?: string;

  @IsEnum(['MXN', 'USD'])
  @IsOptional()
  payment_currency?: string;

  @IsString()
  @IsOptional()
  notes?: string;

  /** Número de pedimento. Solo si el proveedor es internacional. */
  @IsString()
  @IsOptional()
  @MaxLength(30)
  pedimento_number?: string | null;

  /** Número de factura del proveedor. Opcional. */
  @IsString()
  @IsOptional()
  @MaxLength(60)
  vendor_invoice_number?: string | null;

  @IsArray()
  @IsOptional()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  vendor_invoice_numbers?: string[] | null;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateLineItemDto)
  line_items: CreateLineItemDto[];
}
