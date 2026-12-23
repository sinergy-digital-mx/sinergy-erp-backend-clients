export declare class UpdateControlDeskSettingsDto {
    planner_shipments?: boolean;
    confirm_assembly_start?: boolean;
    storage_positions?: boolean;
    realtime?: boolean;
    backorder_on_shortage?: boolean;
    redelivery_on_return?: boolean;
}
export declare class UpdateWarehouseStorageKindDto {
    storage_kind?: 'cold' | 'dry' | null;
}
export declare class DispatchControlDeskJobDto {
    action: 'load' | 'store';
    position_id?: string;
    truck_id?: string;
    driver_id?: string;
}
