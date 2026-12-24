/** Órdenes que ya terminaron: se quedan en el almacén viejo como historia. */
export const CLOSED_ORDER_STATUSES = ['Surtida', 'Entregada', 'Cancelada'];

/** Un renglón de lo que hay que mover, listo para mostrarse. */
export interface WarehouseDependency {
  key: 'stock' | 'orders' | 'transfers' | 'purchases' | 'audits' | 'quotations' | 'shippings' | 'customers' | 'users';
  label: string;
  count: number;
  detail: string | null;
  /** Los primeros folios (para ubicarlos); `count` trae el total. */
  folios: string[];
}

export const plural = (total: number, one: string, many: string): string => `${total} ${total === 1 ? one : many}`;

/** Lo único que impide quitarlo: que no haya a dónde mover lo que tiene. */
export function warehouseRemovalBlocker(name: string, dependencies: number, destinations: number): string | null {
  if (dependencies > 0 && destinations === 0) {
    return `"${name}" tiene registros por mover y la sucursal no tiene otro almacén activo con prefijo. Crea uno y guarda la sucursal primero.`;
  }
  return null;
}

type DeskStatus = string;
const DONE: DeskStatus[] = ['picked', 'short'];

/** Dos tareas de surtido de la misma orden que quedan en un solo almacén. */
export function mergeTaskStatus(a: DeskStatus, b: DeskStatus): DeskStatus {
  if (a === b || b === 'cancelled') return a;
  if (a === 'cancelled') return b;
  if (DONE.includes(a) && DONE.includes(b)) return 'short';
  return 'in_progress';
}

/** El mismo renglón de la orden surtido desde los dos almacenes. */
export function mergeLineStatus(a: DeskStatus, b: DeskStatus): DeskStatus {
  if (a === b || b === 'cancelled') return a;
  if (a === 'cancelled') return b;
  return DONE.includes(a) && DONE.includes(b) ? 'short' : 'pending';
}

export interface LedgerBalance {
  quantity: number;
  cost: number | null;
}

const qty = (value: number): number => parseFloat(value.toFixed(3));
const money = (value: number): number => parseFloat(value.toFixed(4));

/** Costo promedio del saldo; null si el kardex no lo sabe. */
export function averageCost(balance: LedgerBalance | undefined): number | null {
  return balance?.cost && balance.quantity > 0 ? money(balance.cost / balance.quantity) : null;
}

/** Saldo según la existencia real de los lotes. */
export function realBalance(quantity: number, unitCost: number | null): LedgerBalance {
  return { quantity: qty(quantity), cost: unitCost == null ? null : money(quantity * unitCost) };
}

/** Saldo del kardex después de un movimiento (misma regla que InventoryStockLedgerService.append). */
export function nextBalance(previous: LedgerBalance | undefined, delta: number, unitCost: number | null): LedgerBalance {
  const quantity = qty((previous?.quantity ?? 0) + delta);
  if (unitCost == null) return { quantity, cost: previous?.cost ?? null };
  return { quantity, cost: quantity === 0 ? 0 : money((previous?.cost ?? 0) + delta * unitCost) };
}
