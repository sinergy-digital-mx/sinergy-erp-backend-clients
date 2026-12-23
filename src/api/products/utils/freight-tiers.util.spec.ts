import { normalizeFreightTiers } from './freight-tiers.util';

describe('normalizeFreightTiers', () => {
  it('ordena por piezas', () => {
    const result = normalizeFreightTiers([
      { pieces: 3, price: 937.68 },
      { pieces: 1, price: 1358.93 },
    ]);
    expect(result.tiers.map((tier) => tier.pieces)).toEqual([1, 3]);
    expect(result.duplicated).toBeNull();
  });

  it('avisa si se repite el número de piezas', () => {
    expect(normalizeFreightTiers([{ pieces: 2, price: 10 }, { pieces: 2, price: 9 }]).duplicated).toBe(2);
  });
});
