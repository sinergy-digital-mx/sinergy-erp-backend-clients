import { estimateConsumption } from '../customer-consumption.util';

describe('estimateConsumption', () => {
  const now = new Date(2026, 11, 8, 10);

  it('calcula promedios, frecuencia y siguiente pedido', () => {
    const r = estimateConsumption({
      periodQuantity: 120,
      purchaseDays: 4,
      firstPurchaseAt: new Date(2026, 10, 10, 9),
      lastPurchaseAt: new Date(2026, 11, 1, 9),
      weeks: 12,
      now,
    });
    expect(r.weekly_avg).toBe(10);
    expect(r.monthly_avg).toBeCloseTo(43.333, 3);
    expect(r.avg_quantity_per_purchase).toBe(30);
    expect(r.avg_days_between).toBe(7);
    expect(r.expected_quantity).toBe(30);
    expect(r.days_until_next).toBe(0);
    expect(r.due_status).toBe('soon');
  });

  it('sin frecuencia con una sola compra', () => {
    const r = estimateConsumption({
      periodQuantity: 5,
      purchaseDays: 1,
      firstPurchaseAt: new Date(2026, 10, 1),
      lastPurchaseAt: new Date(2026, 10, 1),
      weeks: 8,
      now,
    });
    expect(r.avg_days_between).toBeNull();
    expect(r.next_order_at).toBeNull();
    expect(r.due_status).toBeNull();
    expect(r.weekly_avg).toBe(0.625);
  });

  it('marca atrasado cuando ya pasó la fecha estimada', () => {
    const r = estimateConsumption({
      periodQuantity: 10,
      purchaseDays: 2,
      firstPurchaseAt: new Date(2026, 10, 1),
      lastPurchaseAt: new Date(2026, 10, 8),
      weeks: 8,
      now,
    });
    expect(r.due_status).toBe('overdue');
  });
});
