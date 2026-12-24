export declare class RemoveWarehouseDto {
    destination_warehouse_id?: string;
}
export interface WarehouseRemovalDestination {
    id: string;
    name: string;
    prefix: string | null;
}
export interface WarehouseRemovalSummary {
    id: string;
    name: string;
    status: string;
    in_use: boolean;
    batches: number;
    products: number;
    open_transfers: number;
    open_orders: number;
    blocker: string | null;
    destinations: WarehouseRemovalDestination[];
}
export interface WarehouseRemovalResult {
    id: string;
    status: 'inactive';
    transfer_folio: string | null;
    batches_moved: number;
}
