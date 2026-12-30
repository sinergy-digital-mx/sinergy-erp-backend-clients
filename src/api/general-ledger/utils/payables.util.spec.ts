import { bucketOf, dueDate } from './payables.util';

describe('vencimiento de lo que se debe', () => {
  it('la de contado vence a fin de mes y la de crédito según los días del proveedor', () => {
    const base = { invoiced_on: '2026-12-05', credit_from: '2026-12-06' };
    expect(dueDate({ ...base, method: 'PUE', credit_days: 60 })).toBe('2026-12-31');
    expect(dueDate({ ...base, method: 'PUE', credit_days: 5 })).toBe('2026-12-11');
    expect(dueDate({ ...base, method: 'PPD', credit_days: 30 })).toBe('2027-01-05');
    expect(dueDate({ ...base, method: 'PPD', credit_days: null })).toBeNull();
  });

  it('separa por semanas', () => {
    const today = '2026-12-30';
    expect(bucketOf('2026-12-27', today)).toEqual({ bucket: 'late_7', days_late: 3 });
    expect(bucketOf('2026-12-22', today).bucket).toBe('late_14');
    expect(bucketOf('2026-12-09', today).bucket).toBe('late_21');
    expect(bucketOf('2026-12-08', today)).toEqual({ bucket: 'late_more', days_late: 22 });
    expect(bucketOf('2026-12-30', today).bucket).toBe('soon');
    expect(bucketOf('2027-01-09', today).bucket).toBe('soon');
    expect(bucketOf('2027-01-10', today).bucket).toBe('later');
    expect(bucketOf(null, today).bucket).toBe('no_date');
  });
});
