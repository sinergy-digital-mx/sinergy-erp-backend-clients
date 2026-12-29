import { advisePrice, costTrend, marginOver, unitCost } from './price-advice.util';
import { PLAIN_COST_RULE } from './price-rule.util';

const base = {
  cost: 130,
  previous_cost: 100,
  current_price: 150,
  rule: PLAIN_COST_RULE,
  uom_factor: 1,
  base_factor: 1,
  trend: costTrend([130, 100]),
};

describe('costTrend', () => {
  it('compara el último costo con el anterior y cuenta la racha', () => {
    expect(costTrend([130, 120, 100, 110])).toEqual({ trend: 'up', change_pct: 8.3, streak: 2 });
    expect(costTrend([90, 100])).toEqual({ trend: 'down', change_pct: -10, streak: 1 });
  });

  it('un cambio de nota repite el costo y no cuenta', () => {
    expect(costTrend([120, 120, 100]).change_pct).toBe(20);
    expect(costTrend([120, 120]).trend).toBe('stable');
    expect(costTrend([120]).trend).toBe('unknown');
  });
});

describe('advisePrice', () => {
  it('usa el margen pedido, luego el del producto y luego el de la lista', () => {
    const all = { ...base, requested_margin: 10, product_margin: 20, list_margin: 30 };
    expect(advisePrice(all)).toMatchObject({ basis: 'requested', price: 145 });
    expect(advisePrice({ ...all, requested_margin: null })).toMatchObject({ basis: 'product', price: 155 });
    expect(advisePrice({ ...base, list_margin: 30 })).toMatchObject({ basis: 'list', price: 170 });
  });

  it('sin margen guardado conserva el que tenía el precio', () => {
    expect(advisePrice(base)).toMatchObject({ basis: 'previous_cost', margin_percent: 50, price: 195 });
  });

  it('no recomienda conservar una pérdida', () => {
    expect(advisePrice({ ...base, current_price: 90 })).toBeNull();
    expect(advisePrice({ ...base, current_price: 90, target_margin: 20 })).toMatchObject({ basis: 'target' });
  });

  it('sin saber el costo anterior conserva el precio de hoy', () => {
    expect(advisePrice({ ...base, previous_cost: null, current_price: 151.5 })).toMatchObject({ basis: 'current', price: 151.5 });
  });

  it('da un colchón con tope solo si el costo sube', () => {
    expect(advisePrice({ ...base, list_margin: 0 })!.if_keeps_rising).toBe(150);
    expect(advisePrice({ ...base, trend: costTrend([100, 130]) })!.if_keeps_rising).toBeNull();
  });

  it('respeta la presentación del costo', () => {
    const rule = { cost_divisor: 10, rounding: 'none' as const };
    expect(advisePrice({ ...base, cost: 280, rule, list_margin: 25 })!.price).toBe(35);
    expect(unitCost(280, rule, 10, 1)).toBe(280);
  });

  it('no recomienda si el costo parece de otra presentación', () => {
    // Costo por bulto (1350) contra precio por kilo (40).
    expect(advisePrice({ ...base, cost: 1350, current_price: 40, list_margin: 20 })).toBeNull();
    expect(advisePrice({ ...base, cost: 107, current_price: 58.5, list_margin: 30 })?.price).toBe(140);
  });

  it('sin costo no recomienda', () => expect(advisePrice({ ...base, cost: 0 })).toBeNull());
});

it('la ganancia es sobre el costo', () => {
  expect(marginOver(130, 100)).toBe(30);
  expect(marginOver(130, null)).toBeNull();
});
