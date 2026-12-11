import { EntityManager } from 'typeorm';
export type SalePriceCurrency = 'MXN' | 'USD';
export interface SalePriceRow {
    price: number | string | null | undefined;
    iva_percentage?: number | string | null;
    ieps_percentage?: number | string | null;
    total?: number | string | null;
    currency?: string | null;
}
export interface MxnSalePrice {
    price: number;
    total: number;
    currency: SalePriceCurrency;
    original_price: number | null;
    exchange_rate: number | null;
}
export declare function normalizeSalePriceCurrency(value: unknown): SalePriceCurrency;
export declare function hasUsdSalePrice(rows: Array<{
    currency?: string | null;
}>): boolean;
export declare function toMxnSalePrice(row: SalePriceRow, usdRate: number | null): MxnSalePrice | null;
export declare function loadUsdSaleRate(manager: EntityManager, tenantId: string): Promise<number | null>;
