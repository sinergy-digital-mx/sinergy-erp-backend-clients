import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class RemoveWarehouseDto {
  @ApiPropertyOptional({ description: 'Almacén de la misma sucursal al que se mueve la existencia. Obligatorio si hay existencia.' })
  @IsOptional()
  @IsUUID()
  destination_warehouse_id?: string;
}

export interface WarehouseRemovalDestination {
  id: string;
  name: string;
  prefix: string | null;
}

/** Qué pasa si se quita el almacén (lo que muestra el diálogo). */
export interface WarehouseRemovalSummary {
  id: string;
  name: string;
  status: string;
  /** Con historia no se borra: queda inactivo. */
  in_use: boolean;
  batches: number;
  products: number;
  open_transfers: number;
  open_orders: number;
  /** Motivo por el que hoy no se puede quitar; null si se puede. */
  blocker: string | null;
  destinations: WarehouseRemovalDestination[];
}

export interface WarehouseRemovalResult {
  id: string;
  status: 'inactive';
  transfer_folio: string | null;
  batches_moved: number;
}
