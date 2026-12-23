export declare const SALES_ORDER_FOCUS: readonly ["today", "late", "missing", "to_supply", "in_desk", "ready"];
export type SalesOrderFocus = (typeof SALES_ORDER_FOCUS)[number];
export interface SalesOrderFocusFilter {
    sql: string;
    params: Record<string, unknown>;
}
export declare function salesOrderFocusFilter(focus: SalesOrderFocus, today: string, alias?: string): SalesOrderFocusFilter;
export interface SalesOrderOperationRow {
    general_status: string | null;
    is_today: number | string | null;
    is_late: number | string | null;
    cnt: number | string | null;
}
export type SalesOrderOperationStats = Record<SalesOrderFocus, number>;
export declare function buildOperationStats(rows: SalesOrderOperationRow[]): SalesOrderOperationStats;
export declare function operationToday(now?: Date): string;
