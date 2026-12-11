import { EntityManager } from 'typeorm';
import { getTodayDateString } from '../../pos-shifts/utils/unclosed-shift-alert';

export type SalePriceCurrency = 'MXN' | 'USD';

export interface SalePriceRow {
  price: number | string | null | undefined;
  iva_percentage?: number | string | null;
  ieps_percentage?: number | string | null;
  total?: number | string | null;
  currency?: string | null;
}

/** Precio listo para vender: siempre en pesos. Si venía en USD, guarda el original y el T.C. */
export interface MxnSalePrice {
  price: number;
  total: number;
  currency: SalePriceCurrency;
  original_price: number | null;
  exchange_rate: number | null;
}

export function normalizeSalePriceCurrency(value: unknown): SalePriceCurrency {
  return String(value ?? '').toUpperCase() === 'USD' ? 'USD' : 'MXN';
}

export function hasUsdSalePrice(rows: Array<{ currency?: string | null }>): boolean {
  return rows.some((row) => normalizeSalePriceCurrency(row.currency) === 'USD');
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Convierte el precio de lista a pesos. Un precio en USD sin tipo de cambio no se puede vender:
 * devuelve null para que no se cobre el número en dólares como si fueran pesos.
 */
export function toMxnSalePrice(row: SalePriceRow, usdRate: number | null): MxnSalePrice | null {
  const currency = normalizeSalePriceCurrency(row.currency);
  const price = Number(row.price ?? 0) || 0;
  if (currency === 'MXN') {
    return {
      price,
      total: Number(row.total ?? 0) || 0,
      currency,
      original_price: null,
      exchange_rate: null,
    };
  }
  if (!usdRate || !Number.isFinite(usdRate) || usdRate <= 0) {
    return null;
  }
  const priceMxn = round(price * usdRate, 2);
  const taxRate = (Number(row.iva_percentage ?? 0) + Number(row.ieps_percentage ?? 0)) / 100;
  return {
    price: priceMxn,
    total: round(priceMxn * (1 + taxRate), 2),
    currency,
    original_price: price,
    exchange_rate: usdRate,
  };
}

/**
 * Tipo de cambio de venta del día (pantalla Cambio USD/MXN). Si hoy no se capturó, el último anterior,
 * igual que caja. Solo lectura.
 */
export async function loadUsdSaleRate(manager: EntityManager, tenantId: string): Promise<number | null> {
  const rows: Array<{ exchange_rate: string | number }> = await manager.query(
    `SELECT exchange_rate FROM exchange_rates
      WHERE tenant_id = ? AND rate_date <= ?
      ORDER BY rate_date DESC, created_at DESC
      LIMIT 1`,
    [tenantId, getTodayDateString()],
  );
  const rate = Number(rows[0]?.exchange_rate);
  return Number.isFinite(rate) && rate > 0 ? rate : null;
}
