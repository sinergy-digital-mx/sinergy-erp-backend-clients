import { roundUnitAmount } from '../../../common/utils/unit-amount.util';
import { CostRule, commercialRound, priceFromCost } from './price-rule.util';

export type CostTrend = 'up' | 'down' | 'stable' | 'unknown';

/** De dónde sale el margen con el que se recomienda. */
export type MarginBasis = 'requested' | 'product' | 'list' | 'previous_cost' | 'target' | 'current';

export interface CostTrendView {
  trend: CostTrend;
  /** Cambio del último costo contra el anterior, en %. */
  change_pct: number | null;
  /** Cuántos cambios seguidos van en la misma dirección. */
  streak: number;
}

const EPSILON = 0.0001;
/** Colchón máximo si el costo sigue subiendo: un salto raro no debe disparar el precio. */
const MAX_CUSHION_PCT = 15;

const pct = (value: number): number => Math.round(value * 10) / 10;

/** Tendencia de una serie de costos, del más reciente al más viejo. */
export function costTrend(costs: number[]): CostTrendView {
  const series = costs.filter((cost, index) => cost > 0 && (index === 0 || Math.abs(cost - costs[index - 1]) > EPSILON));
  if (costs.length < 2) return { trend: 'unknown', change_pct: null, streak: 0 };
  if (series.length < 2) return { trend: 'stable', change_pct: 0, streak: 0 };
  const up = series[0] > series[1];
  let streak = 0;
  while (streak + 1 < series.length && series[streak] > series[streak + 1] === up) streak += 1;
  return { trend: up ? 'up' : 'down', change_pct: pct((series[0] / series[1] - 1) * 100), streak };
}

/** Costo de una unidad de venta: 280 por caja de 9.4 kg → 29.79 por kilo. */
export function unitCost(cost: number, rule: CostRule, uomFactor: number, baseFactor: number): number {
  const factor = (uomFactor > 0 ? uomFactor : 1) / (baseFactor > 0 ? baseFactor : 1);
  return roundUnitAmount((cost / (rule.cost_divisor > 0 ? rule.cost_divisor : 1)) * factor);
}

/** Cuánto gana el precio sobre el costo, en % (la misma cuenta que usan las listas). */
export const marginOver = (price: number, cost: number | null): number | null =>
  cost && cost > 0 ? pct((price / cost - 1) * 100) : null;

/**
 * El costo por unidad es más del doble y medio del precio: casi siempre el costo está capturado por bulto
 * y el precio por kilo. Con ese costo no se puede recomendar nada.
 */
export const isCostUnitSuspect = (price: number | null, cost: number | null): boolean =>
  !!price && !!cost && cost > price * 2.5;

export interface PriceAdviceInput {
  /** Costo actual por presentación. */
  cost: number;
  /** Costo con el que se puso el precio de hoy; null = no se sabe. */
  previous_cost: number | null;
  /** Precio de hoy en esta unidad; null = no tiene. */
  current_price: number | null;
  requested_margin?: number | null;
  product_margin?: number | null;
  list_margin?: number | null;
  target_margin?: number | null;
  rule: CostRule;
  uom_factor: number;
  base_factor: number;
  trend: CostTrendView;
}

export interface PriceAdvice {
  price: number;
  margin_percent: number;
  basis: MarginBasis;
  /** Solo si el costo va al alza: precio que aguanta otra subida igual a la última. */
  if_keeps_rising: number | null;
}

/**
 * Precio recomendado con el costo de hoy. El margen es el pedido, el del producto o el de la lista; si no hay,
 * se conserva el que tenía el precio antes de que cambiara el costo. null = no hay con qué calcularlo.
 */
export function advisePrice(input: PriceAdviceInput): PriceAdvice | null {
  if (!(input.cost > 0)) return null;
  if (isCostUnitSuspect(input.current_price, unitCost(input.cost, input.rule, input.uom_factor, input.base_factor))) return null;
  const chosen = chooseMargin(input);
  if (!chosen) return null;
  // Sin regla de redondeo el precio sale con decimales (23.4567): se lleva al de mostrador.
  const priceAt = (cost: number): number => {
    const price = priceFromCost(cost, chosen.margin, input.rule, input.uom_factor, input.base_factor);
    return input.rule.rounding === 'none' ? commercialRound(price) : price;
  };
  const cushion = input.trend.trend === 'up' ? Math.min(input.trend.change_pct ?? 0, MAX_CUSHION_PCT) : 0;
  // Sin margen de referencia se conserva el precio de hoy, tal cual está.
  const price = chosen.basis === 'current' ? input.current_price! : priceAt(input.cost);
  return {
    price,
    margin_percent: pct(chosen.margin),
    basis: chosen.basis,
    if_keeps_rising: cushion > 0 ? Math.max(price, priceAt(input.cost * (1 + cushion / 100))) : null,
  };
}

function chooseMargin(input: PriceAdviceInput): { margin: number; basis: MarginBasis } | null {
  if (input.requested_margin != null) return { margin: input.requested_margin, basis: 'requested' };
  if (input.product_margin != null) return { margin: input.product_margin, basis: 'product' };
  if (input.list_margin != null) return { margin: input.list_margin, basis: 'list' };
  const implied = (cost: number): number =>
    (input.current_price! / unitCost(cost, input.rule, input.uom_factor, input.base_factor) - 1) * 100;
  const hasPrice = (input.current_price ?? 0) > 0;
  if (hasPrice && (input.previous_cost ?? 0) > 0) {
    const margin = implied(input.previous_cost!);
    // Si ya se vendía abajo del costo, conservar ese margen sería recomendar una pérdida.
    if (margin > 0) return { margin, basis: 'previous_cost' };
  }
  if (input.target_margin != null) return { margin: input.target_margin, basis: 'target' };
  if (hasPrice) {
    const margin = implied(input.cost);
    if (margin > 0) return { margin, basis: 'current' };
  }
  return null;
}
