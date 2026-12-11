import {
  IsUUID,
  IsNotEmpty,
  IsArray,
  ValidateNested,
  IsNumber,
  Min,
  Max,
  IsOptional,
  IsDate,
  IsEnum,
  IsString,
  MaxLength,
  ArrayMinSize,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { WasteReason } from '../../../entities/waste/waste.enums';

export enum ReceiptLotMode {
  SINGLE = 'single',
  MULTIPLE = 'multiple',
}

function emptyToUndefined({ value }: { value: unknown }) {
  if (value === '' || value === null) {
    return undefined;
  }
  return value;
}

export class ReceivedLotDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  tag_identifier: string;

  @IsUUID()
  @IsNotEmpty()
  product_uom_id: string;

  @IsNumber()
  @Min(0.001)
  @Max(999999.999)
  quantity: number;

  /** Tamaño (8, 12). Independiente de la UOM de la OC. */
  @IsOptional()
  @Transform(emptyToUndefined)
  @Type(() => Number)
  @IsNumber()
  @Min(0.001)
  @Max(999999.999)
  measure?: number;

  /** Unidad del tamaño (Foot, PIES). Del catálogo UoM; no prellenar con la UOM de la línea. */
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsUUID()
  measure_uom_id?: string;

  /** Parte de `quantity` que llegó mal y se va a merma (UOM de la línea). */
  @IsOptional()
  @Transform(emptyToUndefined)
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(999999.999)
  rejected_quantity?: number;
}

/**
 * DTO for a single received item in a purchase order receipt
 * Validates: Requirements 1.2, 1.3, 1.4, 1.5
 */
export class ReceivedItemDto {
  @IsUUID()
  @IsNotEmpty()
  line_item_id: string;

  /**
   * Pesaje en recepción: kilos reales de toda la línea según la báscula (10 cajas → 187.4 kg).
   * Si viene, el inventario entra con estos kilos en vez de cantidad × factor de la unidad.
   */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.001)
  @Max(9999999.999)
  received_weight?: number;

  /** Interno: factor real (unidad base por unidad de la línea) que sale del peso. No lo manda el cliente. */
  weight_factor?: number;

  /** Almacén donde entra este artículo. Si no viene, el de la OC (solo OC viejas). */
  @IsOptional()
  @IsUUID()
  warehouse_id?: string;

  @IsUUID()
  @IsNotEmpty()
  product_id: string;

  @IsUUID()
  @IsNotEmpty()
  product_uom_id: string;

  @IsNumber()
  @Min(0.001)
  @Max(999999.999)
  quantity: number;

  @IsNumber()
  @Min(0)
  unit_total: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  iva_percentage: number;

  @IsNumber()
  @Min(0)
  iva_unit: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  ieps_percentage: number;

  @IsNumber()
  @Min(0)
  ieps_unit: number;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  expiration_date?: Date | null;

  @IsOptional()
  @IsEnum(ReceiptLotMode)
  lot_mode?: ReceiptLotMode;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ReceivedLotDto)
  lots?: ReceivedLotDto[];

  /** Medida física en modo lote único (p. ej. 8 o 12). */
  @IsOptional()
  @Transform(emptyToUndefined)
  @Type(() => Number)
  @IsNumber()
  @Min(0.001)
  @Max(999999.999)
  measure?: number;

  /** Unidad del tamaño en modo lote único. Independiente de product_uom_id. */
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsUUID()
  measure_uom_id?: string;

  /**
   * Merma en modo lote único: parte de `quantity` que llegó mal (UOM de la línea).
   * En modo múltiple se usa `lots[].rejected_quantity`.
   */
  @IsOptional()
  @Transform(emptyToUndefined)
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(999999.999)
  rejected_quantity?: number;

  /** Motivo de la merma de esta línea (obligatorio si hay merma). */
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsEnum(WasteReason)
  rejection_reason?: WasteReason;

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @MaxLength(1000)
  rejection_notes?: string;
}

/**
 * DTO for receiving a purchase order
 * Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5
 */
export class ReceivePurchaseOrderDto {
  @IsArray()
  @IsNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => ReceivedItemDto)
  received_items: ReceivedItemDto[];

  /** Motivo del faltante. Obligatorio si la recepción queda parcial. */
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @MaxLength(1000)
  shortage_reason?: string;

  /** Notas generales de la recepción. */
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
