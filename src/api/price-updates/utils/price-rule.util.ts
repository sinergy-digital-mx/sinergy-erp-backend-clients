import { roundUnitAmount } from '../../../common/utils/unit-amount.util';

export type PriceRounding = 'none' | 'unit' | 'cost_unit';
export type SourceOperation = 'divide' | 'multiply' | 'add';

/** Presentación del costo: 280 por caja de 9.4 kg → divisor 9.4. */
export interface CostRule {
  cost_divisor: number;
  rounding: PriceRounding;
}

export const PLAIN_COST_RULE: CostRule = { cost_divisor: 1, rounding: 'none' };

/** Redondeo de mostrador: de 5 en 5 desde $100, a peso desde $10 y a 50 centavos abajo de eso. */
export function commercialRound(value: number): number {
  const step = value >= 100 ? 5 : value >= 10 ? 1 : 0.5;
  // Quita el ruido binario (202.49999999999997) antes de decidir hacia dónde redondear.
  return roundUnitAmount(Math.round(Number((value / step).toFixed(6))) * step);
}

/** Precio de una unidad a partir del costo de la presentación y el margen. */
export function priceFromCost(
  cost: number,
  marginPercent: number,
  rule: CostRule,
  uomFactor = 1,
  baseFactor = 1,
): number {
  const factor = (uomFactor > 0 ? uomFactor : 1) / (baseFactor > 0 ? baseFactor : 1);
  const divisor = rule.cost_divisor > 0 ? rule.cost_divisor : 1;
  const presentation = cost * (1 + marginPercent / 100);
  if (rule.rounding === 'cost_unit') {
    return roundUnitAmount((commercialRound(presentation) / divisor) * factor);
  }
  const price = (presentation / divisor) * factor;
  return rule.rounding === 'unit' ? commercialRound(price) : roundUnitAmount(price);
}

/** Precio (o costo) de un producto que depende de otro. */
export function fromSource(value: number, operation: SourceOperation, amount: number): number {
  if (operation === 'divide') return amount > 0 ? roundUnitAmount(value / amount) : roundUnitAmount(value);
  if (operation === 'multiply') return roundUnitAmount(value * amount);
  return roundUnitAmount(value + amount);
}

export interface LiveCost {
  cost: number;
  at: Date;
}

/** Producto donde Compras captura el costo: el mismo o, si sale de otro (kilo ← caja), su origen. */
export function costOwnerOf(
  productId: string,
  sourceOf: (id: string) => { product_id: string } | null | undefined,
): string {
  let owner = productId;
  for (let depth = 0; depth < 5; depth += 1) {
    const source = sourceOf(owner);
    if (!source) break;
    owner = source.product_id;
  }
  return owner;
}

/**
 * Costo de Compras que le toca a un producto: el suyo o, si sale de otro (kilo ← caja), el de su origen ya convertido.
 * Un recargo fijo (+6) es de precio, no de costo.
 */
export function purchaseCostOf(
  productId: string,
  live: ReadonlyMap<string, LiveCost>,
  sourceOf: (id: string) => { product_id: string; operation: SourceOperation; value: number } | null | undefined,
  depth = 0,
): LiveCost | null {
  const source = sourceOf(productId);
  if (!source) return live.get(productId) ?? null;
  if (depth >= 5) return null;
  const origin = purchaseCostOf(source.product_id, live, sourceOf, depth + 1);
  if (!origin || source.operation === 'add') return origin;
  return { cost: fromSource(origin.cost, source.operation, source.value), at: origin.at };
}
