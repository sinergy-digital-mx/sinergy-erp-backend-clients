export declare const SALES_ORDER_STATUS_CREATED = "Creada";
export declare const SALES_ORDER_STATUS_CREATED_PEPS = "Creada PEPS";
export declare const SALES_ORDER_STATUS_SELECTING = "En Selecci\u00F3n";
export declare const SALES_ORDER_STATUS_READY_TO_SHIP = "Lista para env\u00EDo";
export declare const SALES_ORDER_STATUS_READY_LEGACY = "Lista para entrega";
export declare const SALES_ORDER_STATUS_ON_TRUCK = "En cami\u00F3n";
export declare const SALES_ORDER_STATUS_ON_TRUCK_LEGACY = "En Camino";
export declare const SALES_ORDER_DESK_STATUSES: readonly ["Creada", "Creada PEPS", "En Selección", "Lista para envío", "Lista para entrega", "En camión", "En Camino"];
export declare function isReadyToShipStatus(status?: string | null): boolean;
export declare function isOnTruckStatus(status?: string | null): boolean;
export declare function isLockedDeskStatus(status?: string | null): boolean;
export declare function statusWhenLoaded(order: {
    requires_selection_assembly?: boolean | null;
    general_status?: string | null;
}): string;
