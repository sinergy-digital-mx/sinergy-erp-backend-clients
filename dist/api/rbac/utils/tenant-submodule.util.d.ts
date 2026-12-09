type QueryFn = (sql: string, params: unknown[]) => Promise<Array<Record<string, unknown>>>;
export declare function loadEnabledSubmodules(query: QueryFn, tenantId: string): Promise<string[]>;
export declare function isSubmoduleEnabled(query: QueryFn, tenantId: string, code: string): Promise<boolean>;
export declare const SPECIAL_ORDERS_SUBMODULE = "special_orders";
export declare const PRODUCT_SIZES_SUBMODULE = "product_sizes";
export declare const POS_SCALE_SUBMODULE = "pos_scale";
export {};
