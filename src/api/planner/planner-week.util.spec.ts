import { bucketPlannerWeek, mondayOf, weekDaysFrom } from './planner-week.util';
import { PlannerCard } from './planner-week.util';

function card(partial: Partial<PlannerCard> & Pick<PlannerCard, 'sales_order_id' | 'folio'>): PlannerCard {
  return {
    customer_id: 0,
    customer_name: partial.folio,
    city: null,
    general_status: 'Creada',
    tentative_date: null,
    route_code: null,
    route_name: null,
    sort_order: null,
    planned_date: null,
    has_placement: false,
    planner_shipment_id: null,
    ...partial,
  };
}

describe('planner week', () => {
  it('snaps any weekday to Monday', () => {
    expect(mondayOf('2026-11-23')).toBe('2026-11-23');
    expect(mondayOf('2026-11-25')).toBe('2026-11-23');
    expect(mondayOf('2026-11-29')).toBe('2026-11-23');
    expect(mondayOf('2026-12-01')).toBe('2026-11-30');
  });

  it('builds seven days from Monday through Sunday', () => {
    expect(weekDaysFrom('2026-11-26')).toEqual([
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
    ]);
  });

  it('places an order on its delivery date unless it was pulled back to the inbox', () => {
    const days = weekDaysFrom('2026-11-23');
    const bucket = bucketPlannerWeek(
      [
        card({ sales_order_id: 'a', folio: 'B', tentative_date: '2026-11-25' }),
        card({ sales_order_id: 'b', folio: 'A', tentative_date: '2026-11-25' }),
        card({ sales_order_id: 'c', folio: 'C', tentative_date: '2026-12-02' }),
        card({ sales_order_id: 'd', folio: 'D', tentative_date: null }),
        card({
          sales_order_id: 'e',
          folio: 'E',
          tentative_date: '2026-11-20',
          planned_date: '2026-11-24',
          sort_order: 1,
        }),
        card({
          sales_order_id: 'f',
          folio: 'F',
          tentative_date: '2026-11-24',
          planned_date: '2026-11-24',
          sort_order: 0,
        }),
        card({
          sales_order_id: 'g',
          folio: 'G',
          planned_date: '2026-12-01',
          sort_order: 0,
        }),
      ],
      days,
    );

    expect(bucket.unscheduled.map((item) => item.folio)).toEqual(['D']);
    expect(bucket.outside_count).toBe(1);
    expect(bucket.days[1].items.map((item) => item.folio)).toEqual(['F', 'E']);
    expect(bucket.days[2].items.map((item) => item.folio)).toEqual(['A', 'B']);
  });
});
