import {
  IsObject,
  IsArray,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
  ArrayMinSize,
  IsNumber,
  IsEnum,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ShippingOrderItemDto {
  @IsUUID()
  sales_order_id: string;

  @IsInt()
  @Min(1)
  stop_sequence: number;

  @IsOptional()
  @IsInt()
  customer_address_id?: number;
}

export class CreateShippingDto {
  @IsDateString()
  shipping_date: string;

  @IsUUID()
  driver_id: string;

  @IsUUID()
  truck_id: string;

  @IsUUID()
  billing_branch_id: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ShippingOrderItemDto)
  orders?: ShippingOrderItemDto[];

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  inventory_transfer_ids?: string[];
}

export class PreviewShippingDto {
  @IsUUID()
  billing_branch_id: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ShippingOrderItemDto)
  orders: ShippingOrderItemDto[];
}

export class AddShippingStopsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ShippingOrderItemDto)
  orders: ShippingOrderItemDto[];
}

export class AddShippingTransfersDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  inventory_transfer_ids: string[];
}

export class UpdateShippingStatusDto {
  @IsNotEmpty()
  @IsString()
  status: string;
}

export class SetShippingStopAddressDto {
  @IsInt()
  @Min(1)
  customer_address_id: number;
}

export class ResolveOrdersDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  sales_order_ids: string[];
}

export class QueryDriversDto {
  @IsOptional()
  @IsUUID()
  billing_branch_id?: string;
}

export class QueryShippingDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 20;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsUUID()
  driver_id?: string;

  @IsOptional()
  @IsUUID()
  truck_id?: string;

  @IsOptional()
  @IsUUID()
  billing_branch_id?: string;

  /** Viajes donde la sucursal es origen o destino. */
  @IsOptional()
  @IsUUID()
  involved_billing_branch_id?: string;

  /** Varias sucursales separadas por coma («Todas» de un usuario con varias asignadas). */
  @IsOptional()
  @IsString()
  involved_billing_branch_ids?: string;

  @IsOptional()
  @IsUUID()
  origin_warehouse_id?: string;

  @IsOptional()
  @IsDateString()
  date_from?: string;

  @IsOptional()
  @IsDateString()
  date_to?: string;
}

/** Órdenes elegibles para el wizard de envío (sucursal origen). */
export class QueryAvailableShippingOrdersDto {
  @IsUUID()
  billing_branch_id: string;

  @IsOptional()
  @IsUUID()
  fiscal_configuration_id?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 50;
}

export class UpdateShippingCrewDto {
  @IsUUID()
  driver_id: string;

  @IsUUID()
  truck_id: string;
}

/** Pasar una orden a otro viaje; sin destino, queda libre para otro envío. */
export class MoveShippingStopDto {
  @IsOptional()
  @IsUUID()
  target_shipping_id?: string | null;
}

export class StampCartaPorteDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0.001)
  peso_bruto_kg: number;

  @IsOptional()
  @IsEnum(['demo', 'production'])
  environment?: 'demo' | 'production';

  /** Km por destino (clave de GET :id/carta-porte/route → distancia desde el punto anterior). */
  @IsOptional()
  @IsObject()
  distances_km?: Record<string, number>;
}
