import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { WarehouseDependency } from '../utils/warehouse-removal.util';

export class RemoveWarehouseDto {
  @ApiPropertyOptional({ description: 'Almacén de la misma sucursal al que se mueve todo. Obligatorio si hay algo que mover.' })
  @IsOptional()
  @IsUUID()
  destination_warehouse_id?: string;
}

export interface WarehouseRemovalDestination {
  id: string;
  name: string;
  prefix: string | null;
}

/** Qué se mueve si se quita el almacén (lo que muestra el diálogo). */
export interface WarehouseRemovalSummary {
  id: string;
  name: string;
  status: string;
  /** Con historia no se borra: queda inactivo. */
  in_use: boolean;
  /** Todo lo vivo que apunta al almacén; vacío = se desactiva sin preguntar destino. */
  dependencies: WarehouseDependency[];
  /** Motivo por el que hoy no se puede quitar; null si se puede. */
  blocker: string | null;
  destinations: WarehouseRemovalDestination[];
}

export interface WarehouseRemovalResult {
  id: string;
  status: 'inactive';
  destination: WarehouseRemovalDestination | null;
  /** Lo que se movió, contado dentro de la misma operación. */
  moved: WarehouseDependency[];
}
