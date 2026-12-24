/** Tope de lotes que se mueven en una sola operación (cada lote son varias escrituras). */
export const MAX_REMOVAL_BATCHES = 300;

export interface WarehouseRemovalCounts {
  batches: number;
  open_transfers: number;
  open_orders: number;
  destinations: number;
  /** Folios que lo impiden (los primeros), para que el usuario los ubique. */
  order_folios?: string[];
  transfer_folios?: string[];
}

function folioList(folios: string[] | undefined, total: number): string {
  if (!folios?.length) return '';
  return ` (${folios.join(', ')}${total > folios.length ? '…' : ''})`;
}

/** Motivo por el que no se puede quitar el almacén, listo para el usuario; null si se puede. */
export function warehouseRemovalBlocker(name: string, counts: WarehouseRemovalCounts): string | null {
  if (counts.open_orders > 0) {
    const orders = counts.open_orders === 1 ? '1 orden de venta' : `${counts.open_orders} órdenes de venta`;
    return `"${name}" tiene producto apartado para ${orders} sin surtir${folioList(counts.order_folios, counts.open_orders)}. Súrtelas o cancélalas primero.`;
  }
  if (counts.open_transfers > 0) {
    const transfers = counts.open_transfers === 1 ? '1 transferencia' : `${counts.open_transfers} transferencias`;
    return `"${name}" tiene ${transfers} sin recibir${folioList(counts.transfer_folios, counts.open_transfers)}. Recíbelas o cancélalas primero.`;
  }
  if (counts.batches > MAX_REMOVAL_BATCHES) {
    return `"${name}" tiene ${counts.batches} lotes con existencia y aquí se mueven hasta ${MAX_REMOVAL_BATCHES}. Muévelos por partes desde Transferencias.`;
  }
  if (counts.batches > 0 && counts.destinations === 0) {
    return `"${name}" tiene existencia y la sucursal no tiene otro almacén activo con prefijo a dónde moverla.`;
  }
  return null;
}
