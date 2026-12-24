type QueryFn = (sql: string, params: unknown[]) => Promise<Array<Record<string, unknown>>>;
export declare const WAREHOUSE_USAGE_COLUMNS: ReadonlyArray<readonly [table: string, column: string]>;
export declare function findWarehousesInUse(query: QueryFn, warehouseIds: string[]): Promise<Set<string>>;
export declare function assertWarehousesRemovable(query: QueryFn, warehouses: Array<{
    id: string;
    name: string;
}>): Promise<void>;
export {};
