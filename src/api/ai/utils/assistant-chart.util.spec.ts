import { bucketStart, disambiguate, fitBucket, rangeLabel, timePoints, topPoints } from './assistant-chart.util';

describe('assistant-chart.util', () => {
  it('la semana empieza en lunes, también en domingo y al cambiar de año', () => {
    expect(bucketStart('2026-12-31', 'week')).toBe('2026-12-28');
    expect(bucketStart('2027-01-03', 'week')).toBe('2026-12-28');
    expect(bucketStart('2026-12-28', 'week')).toBe('2026-12-28');
  });

  it('los días sin órdenes salen en cero', () => {
    const points = timePoints([{ day: '2026-12-01', value: 2 }, { day: '2026-12-03', value: 5 }], '2026-12-01', '2026-12-04', 'day');
    expect(points.map((p) => p.value)).toEqual([2, 0, 5, 0]);
    expect(points[0]).toMatchObject({ label: 'Dec 1', detail: 'Dec 1 26' });
  });

  it('junta los días por mes', () => {
    const points = timePoints([{ day: '2026-11-30', value: 1 }, { day: '2026-12-01', value: 2 }, { day: '2026-12-31', value: 3 }], '2026-11-15', '2026-12-31', 'month');
    expect(points.map((p) => [p.label, p.value])).toEqual([['Nov 2026', 1], ['Dec 2026', 5]]);
  });

  it('un rango largo por día sube a semana o mes', () => {
    expect(fitBucket('2026-12-01', '2026-12-31', 'day')).toBe('day');
    expect(fitBucket('2026-06-01', '2026-12-31', 'day')).toBe('week');
    expect(fitBucket('2024-01-01', '2026-12-31', 'day')).toBe('month');
  });

  it('ordena de mayor a menor y dice cuántos faltan', () => {
    const result = topPoints([{ label: 'A', value: 1 }, { label: 'B', value: 3 }, { label: '', value: 2 }], 2);
    expect(result).toEqual({ points: [{ label: 'B', value: 3 }, { label: 'Sin dato', value: 2 }], hidden: 1 });
  });

  it('solo distingue por razón social las sucursales repetidas', () => {
    const rows = disambiguate([{ name: 'CEDIS', company: 'X' }, { name: 'CEDIS', company: 'Y' }, { name: 'CENTRO', company: 'X' }]);
    expect(rows.map((r) => r.label)).toEqual(['CEDIS · X', 'CEDIS · Y', 'CENTRO']);
  });

  it('un solo día no se muestra como rango', () => {
    expect(rangeLabel('2026-12-31', '2026-12-31')).toBe('Dec 31 26');
  });
});
