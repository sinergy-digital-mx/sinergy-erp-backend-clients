import { DataSource } from 'typeorm';
export interface ControlDeskSettings {
    planner_shipments: boolean;
    confirm_assembly_start: boolean;
    storage_positions: boolean;
    realtime: boolean;
    backorder_on_shortage: boolean;
    redelivery_on_return: boolean;
}
export declare const CONTROL_DESK_SETTING_KEYS: (keyof ControlDeskSettings)[];
export declare const DEFAULT_CONTROL_DESK_SETTINGS: ControlDeskSettings;
export declare function normalizeControlDeskSettings(raw: unknown): ControlDeskSettings;
export declare class ControlDeskSettingsService {
    private readonly dataSource;
    private readonly logger;
    constructor(dataSource: DataSource);
    get(tenantId: string): Promise<ControlDeskSettings>;
    update(tenantId: string, patch: Partial<ControlDeskSettings>): Promise<ControlDeskSettings>;
}
