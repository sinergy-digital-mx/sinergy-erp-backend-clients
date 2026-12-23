import { PLAIN_COST_RULE, commercialRound, costOwnerOf, fromSource, priceFromCost, purchaseCostOf } from './price-rule.util';
import { priceFromMargin } from './price-update.util';

describe('price rules', () => {
  it('rounds like the counter does', () => {
    expect(commercialRound(369.6)).toBe(370);
    expect(commercialRound(202.5)).toBe(205);
    expect(commercialRound(17.5)).toBe(18);
    expect(commercialRound(6.6)).toBe(6.5);
  });

  it('prices the box and then splits it into kilos', () => {
    const box = priceFromCost(280, 32, { cost_divisor: 1, rounding: 'cost_unit' });
    expect(box).toBe(370);
    expect(fromSource(375, 'divide', 9.4)).toBe(39.8936);
    expect(priceFromCost(350, 35, { cost_divisor: 24, rounding: 'cost_unit' })).toBe(19.7917);
  });

  it('splits a dozen before rounding the piece', () => {
    expect(priceFromCost(150, 40, { cost_divisor: 12, rounding: 'unit' })).toBe(18);
  });

  it('scales a product with two units', () => {
    const rule = { cost_divisor: 9, rounding: 'cost_unit' as const };
    expect(priceFromCost(350, 50, rule, 9, 1)).toBe(525);
  });

  it('derives from another product', () => {
    expect(fromSource(135, 'multiply', 2.2)).toBe(297);
    expect(fromSource(31.1111, 'add', 6)).toBe(37.1111);
  });

  it('matches the list margin when the product has no rule', () => {
    for (const [cost, margin, factor] of [[20, 15, 1], [10.125, 0, 1], [33.33, 27.5, 12]]) {
      expect(priceFromCost(cost, margin, PLAIN_COST_RULE, factor, 1)).toBe(priceFromMargin(cost, margin, factor, 1));
    }
  });
});

describe('costOwnerOf', () => {
  const sources: Record<string, { product_id: string }> = { pelada: { product_id: 'kilo' }, kilo: { product_id: 'caja' } };

  it('sigue la liga hasta el producto donde se captura', () => {
    expect(costOwnerOf('pelada', (id) => sources[id])).toBe('caja');
    expect(costOwnerOf('caja', (id) => sources[id])).toBe('caja');
  });
});

describe('purchaseCostOf', () => {
  const at = new Date('2026-12-22T10:00:00Z');
  const live = new Map([['caja', { cost: 280, at }]]);
  const sources: Record<string, { product_id: string; operation: 'divide' | 'multiply' | 'add'; value: number }> = {
    kilo: { product_id: 'caja', operation: 'divide', value: 9.4 },
    pelada: { product_id: 'kilo', operation: 'add', value: 6 },
    huerfano: { product_id: 'otro', operation: 'divide', value: 2 },
  };
  const costOf = (id: string) => purchaseCostOf(id, live, (key) => sources[key])?.cost ?? null;

  it('toma el costo propio o lo convierte desde su origen', () => {
    expect(costOf('caja')).toBe(280);
    expect(costOf('kilo')).toBe(29.7872);
    expect(costOf('pelada')).toBe(29.7872);
  });

  it('sin costo de compras no inventa uno', () => {
    expect(costOf('huerfano')).toBeNull();
    expect(costOf('sin-regla')).toBeNull();
  });
});
