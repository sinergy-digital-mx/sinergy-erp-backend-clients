import { WarehouseDependency } from '../utils/warehouse-removal.util';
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
    dependencies: WarehouseDependency[];
    blocker: string | null;
    destinations: WarehouseRemovalDestination[];
}
export interface WarehouseRemovalResult {
    id: string;
    status: 'inactive';
    destination: WarehouseRemovalDestination | null;
    moved: WarehouseDependency[];
}
