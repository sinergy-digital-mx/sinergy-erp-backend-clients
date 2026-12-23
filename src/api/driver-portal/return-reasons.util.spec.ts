import { resolveReturnReasons } from './return-reasons.util';

const details = [
  { id: 'a', quantity: 10, product: { name: 'Jícama' } },
  { id: 'b', quantity: 12, product: { name: 'Lechuga' } },
  { id: 'c', quantity: 3, product: { name: 'Fresa' } },
] as never[];

describe('resolveReturnReasons', () => {
  it('guarda un motivo por producto e ignora los completos', () => {
    const result = resolveReturnReasons(
      {
        status: 'partial',
        lines: [
          { sales_order_detail_id: 'b', delivered_quantity: 5, reason: 'damaged' },
          { sales_order_detail_id: 'c', delivered_quantity: 0, reason: 'other', notes: 'Se equivocó de talla' },
        ],
      },
      details,
      new Map([['a', 10], ['b', 5], ['c', 0]]),
    );
    expect(result.has('a')).toBe(false);
    expect(result.get('b')).toEqual({ reason: 'damaged', notes: null });
    expect(result.get('c')).toEqual({ reason: 'other', notes: 'Se equivocó de talla' });
  });

  it('usa el motivo general si el producto no trae (app anterior)', () => {
    const result = resolveReturnReasons(
      { status: 'not_delivered', reason: 'customer_absent' },
      details,
      new Map([['a', 0], ['b', 0], ['c', 0]]),
    );
    expect([...result.values()].map((r) => r.reason)).toEqual(Array(3).fill('customer_absent'));
  });

  it('rechaza un producto incompleto sin motivo y «otro» sin nota', () => {
    const delivered = new Map([['a', 10], ['b', 5], ['c', 3]]);
    const line = { sales_order_detail_id: 'b', delivered_quantity: 5 };
    expect(() => resolveReturnReasons({ status: 'partial', lines: [line] }, details, delivered)).toThrow(/Lechuga/);
    expect(() =>
      resolveReturnReasons({ status: 'partial', lines: [{ ...line, reason: 'other' }] }, details, delivered),
    ).toThrow(/Escribe el motivo/);
  });
});
