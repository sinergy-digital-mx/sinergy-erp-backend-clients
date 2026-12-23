type QueryFn = (sql: string, params: unknown[]) => Promise<Array<Record<string, unknown>>>;
export declare function loadEnabledSubmodules(query: QueryFn, tenantId: string): Promise<string[]>;
export declare function isSubmoduleEnabled(query: QueryFn, tenantId: string, code: string): Promise<boolean>;
export declare const SPECIAL_ORDERS_SUBMODULE = "special_orders";
export declare const PRODUCT_SIZES_SUBMODULE = "product_sizes";
export declare const PRODUCT_FREIGHT_SUBMODULE = "product_freight";
export declare const POS_NO_INVENTORY_SUBMODULE = "pos_no_inventory";
export declare const POS_DIRECT_SALE_SUBMODULE = "pos_direct_sale";
export declare const POS_CREDIT_PAYMENTS_SUBMODULE = "pos_credit_payments";
export declare const ADVANCE_PAYMENTS_SUBMODULE = "advance_payments";
export declare function isAdvanceInvoicingEnabled(query: QueryFn, fiscal: {
    tenant_id?: string | null;
    advance_invoicing_enabled?: boolean | number | null;
} | null | undefined): Promise<boolean>;
export {};
