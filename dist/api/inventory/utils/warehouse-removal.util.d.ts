export declare const MAX_REMOVAL_BATCHES = 300;
export interface WarehouseRemovalCounts {
    batches: number;
    open_transfers: number;
    open_orders: number;
    destinations: number;
    order_folios?: string[];
    transfer_folios?: string[];
}
export declare function warehouseRemovalBlocker(name: string, counts: WarehouseRemovalCounts): string | null;
