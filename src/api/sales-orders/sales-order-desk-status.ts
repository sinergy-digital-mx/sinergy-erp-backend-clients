/** Estatus de la orden cuando pasa por selección y armado. Los valores viejos se siguen leyendo. */

export const SALES_ORDER_STATUS_CREATED = 'Creada';
export const SALES_ORDER_STATUS_CREATED_PEPS = 'Creada PEPS';
export const SALES_ORDER_STATUS_SELECTING = 'En Selección';
export const SALES_ORDER_STATUS_READY_TO_SHIP = 'Lista para envío';
export const SALES_ORDER_STATUS_READY_LEGACY = 'Lista para entrega';
export const SALES_ORDER_STATUS_ON_TRUCK = 'En camión';
export const SALES_ORDER_STATUS_ON_TRUCK_LEGACY = 'En Camino';

export const SALES_ORDER_DESK_STATUSES = [
  SALES_ORDER_STATUS_CREATED,
  SALES_ORDER_STATUS_CREATED_PEPS,
  SALES_ORDER_STATUS_SELECTING,
  SALES_ORDER_STATUS_READY_TO_SHIP,
  SALES_ORDER_STATUS_READY_LEGACY,
  SALES_ORDER_STATUS_ON_TRUCK,
  SALES_ORDER_STATUS_ON_TRUCK_LEGACY,
] as const;

export function isReadyToShipStatus(status?: string | null): boolean {
  return status === SALES_ORDER_STATUS_READY_TO_SHIP || status === SALES_ORDER_STATUS_READY_LEGACY;
}

export function isOnTruckStatus(status?: string | null): boolean {
  return status === SALES_ORDER_STATUS_ON_TRUCK || status === SALES_ORDER_STATUS_ON_TRUCK_LEGACY;
}

export function isLockedDeskStatus(status?: string | null): boolean {
  return isReadyToShipStatus(status) || isOnTruckStatus(status);
}

/** Al subirla a una unidad. La de selección queda En camión; el resto sigue En Camino. */
export function statusWhenLoaded(order: {
  requires_selection_assembly?: boolean | null;
  general_status?: string | null;
}): string {
  if (order.requires_selection_assembly || isReadyToShipStatus(order.general_status)) {
    return SALES_ORDER_STATUS_ON_TRUCK;
  }
  return SALES_ORDER_STATUS_ON_TRUCK_LEGACY;
}
