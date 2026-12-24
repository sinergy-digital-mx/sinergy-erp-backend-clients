export declare const CLOSED_ORDER_STATUSES: string[];
export interface WarehouseDependency {
    key: 'stock' | 'orders' | 'transfers' | 'purchases' | 'audits' | 'quotations' | 'shippings' | 'customers' | 'users';
    label: string;
    count: number;
    detail: string | null;
    folios: string[];
}
export declare const plural: (total: number, one: string, many: string) => string;
export declare function warehouseRemovalBlocker(name: string, dependencies: number, destinations: number): string | null;
type DeskStatus = string;
export declare function mergeTaskStatus(a: DeskStatus, b: DeskStatus): DeskStatus;
export declare function mergeLineStatus(a: DeskStatus, b: DeskStatus): DeskStatus;
export interface LedgerBalance {
    quantity: number;
    cost: number | null;
}
export declare function averageCost(balance: LedgerBalance | undefined): number | null;
export declare function realBalance(quantity: number, unitCost: number | null): LedgerBalance;
export declare function nextBalance(previous: LedgerBalance | undefined, delta: number, unitCost: number | null): LedgerBalance;
export {};
