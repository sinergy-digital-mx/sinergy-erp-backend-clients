import { comparePriceLists } from './price-list-order.util';

describe('comparePriceLists', () => {
  const order = (lists: Array<{ created_at: string; list_number: number | null }>) =>
    [...lists].sort(comparePriceLists).map((list) => list.list_number);

  it('la más antigua va primero aunque su número sea mayor', () => {
    expect(order([
      { created_at: '2026-12-02T00:00:00Z', list_number: 1 },
      { created_at: '2026-12-01T00:00:00Z', list_number: 9 },
    ])).toEqual([9, 1]);
  });

  it('en el mismo segundo decide el número y sin número va al final', () => {
    const created_at = '2026-12-29T22:47:27Z';
    expect(order([
      { created_at, list_number: null },
      { created_at, list_number: 27 },
      { created_at, list_number: 2 },
    ])).toEqual([2, 27, null]);
  });
});
