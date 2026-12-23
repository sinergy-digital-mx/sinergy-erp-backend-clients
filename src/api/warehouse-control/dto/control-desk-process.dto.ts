import { IsBoolean, IsIn, IsOptional, IsUUID } from 'class-validator';

export class UpdateControlDeskSettingsDto {
  @IsOptional()
  @IsBoolean()
  planner_shipments?: boolean;

  @IsOptional()
  @IsBoolean()
  confirm_assembly_start?: boolean;

  @IsOptional()
  @IsBoolean()
  storage_positions?: boolean;

  @IsOptional()
  @IsBoolean()
  realtime?: boolean;

  @IsOptional()
  @IsBoolean()
  backorder_on_shortage?: boolean;

  @IsOptional()
  @IsBoolean()
  redelivery_on_return?: boolean;
}

export class UpdateWarehouseStorageKindDto {
  /** `cold` (frío), `dry` (seco) o null para deducirlo del nombre. */
  @IsOptional()
  @IsIn(['cold', 'dry', null])
  storage_kind?: 'cold' | 'dry' | null;
}

/** Al terminar el armado: subir a la unidad del envío planeado o guardar en resguardo. */
export class DispatchControlDeskJobDto {
  @IsIn(['load', 'store'])
  action: 'load' | 'store';

  /** store: posición de resguardo (si falta, la siguiente libre). */
  @IsOptional()
  @IsUUID()
  position_id?: string;

  /** load: unidad y chofer si el envío planeado aún no los tiene. */
  @IsOptional()
  @IsUUID()
  truck_id?: string;

  @IsOptional()
  @IsUUID()
  driver_id?: string;
}
