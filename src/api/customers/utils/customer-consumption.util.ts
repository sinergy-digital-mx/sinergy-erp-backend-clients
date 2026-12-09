/** Semanas promedio por mes (52 / 12). */
export const WEEKS_PER_MONTH = 52 / 12;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Días antes de la fecha estimada en que el pedido se marca como «próximo». */
const SOON_DAYS = 2;

export type ConsumptionDueStatus = 'overdue' | 'soon' | 'scheduled';

export interface ConsumptionInput {
  /** Cantidad total del periodo (unidad base del producto). */
  periodQuantity: number;
  /** Días distintos con compra dentro del periodo. */
  purchaseDays: number;
  firstPurchaseAt: Date | null;
  lastPurchaseAt: Date | null;
  weeks: number;
  now: Date;
}

export interface ConsumptionEstimate {
  weekly_avg: number;
  monthly_avg: number;
  avg_quantity_per_purchase: number;
  /** Días promedio entre compras; null con una sola compra en el periodo. */
  avg_days_between: number | null;
  purchases_per_week: number;
  next_order_at: string | null;
  expected_quantity: number | null;
  days_until_next: number | null;
  due_status: ConsumptionDueStatus | null;
}

function round(value: number, decimals = 3): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function startOfDay(date: Date): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Promedios y siguiente pedido estimado de un producto.
 * - Promedio semanal = cantidad del periodo / semanas del periodo.
 * - Promedio mensual = semanal × 52/12.
 * - Frecuencia = días entre la primera y la última compra / (días con compra − 1).
 * - Siguiente pedido = última compra + frecuencia; cantidad esperada = promedio por compra.
 */
export function estimateConsumption(input: ConsumptionInput): ConsumptionEstimate {
  const weeks = Math.max(1, input.weeks);
  const purchaseDays = Math.max(0, input.purchaseDays);
  const quantity = Math.max(0, input.periodQuantity);
  const weekly = quantity / weeks;
  const perPurchase = purchaseDays > 0 ? quantity / purchaseDays : 0;

  let avgDaysBetween: number | null = null;
  if (purchaseDays >= 2 && input.firstPurchaseAt && input.lastPurchaseAt) {
    const span =
      (startOfDay(input.lastPurchaseAt) - startOfDay(input.firstPurchaseAt)) / DAY_MS;
    if (span > 0) avgDaysBetween = span / (purchaseDays - 1);
  }

  let nextOrderAt: string | null = null;
  let daysUntilNext: number | null = null;
  let dueStatus: ConsumptionDueStatus | null = null;
  if (avgDaysBetween != null && input.lastPurchaseAt) {
    const next = startOfDay(input.lastPurchaseAt) + Math.round(avgDaysBetween) * DAY_MS;
    nextOrderAt = new Date(next).toISOString();
    daysUntilNext = Math.round((next - startOfDay(input.now)) / DAY_MS);
    dueStatus = daysUntilNext < 0 ? 'overdue' : daysUntilNext <= SOON_DAYS ? 'soon' : 'scheduled';
  }

  return {
    weekly_avg: round(weekly),
    monthly_avg: round(weekly * WEEKS_PER_MONTH),
    avg_quantity_per_purchase: round(perPurchase),
    avg_days_between: avgDaysBetween == null ? null : round(avgDaysBetween, 1),
    purchases_per_week: round(purchaseDays / weeks, 2),
    next_order_at: nextOrderAt,
    expected_quantity: avgDaysBetween == null ? null : round(perPurchase),
    days_until_next: daysUntilNext,
    due_status: dueStatus,
  };
}
