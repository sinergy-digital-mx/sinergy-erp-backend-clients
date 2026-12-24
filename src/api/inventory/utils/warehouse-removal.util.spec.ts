import {
  averageCost,
  mergeLineStatus,
  mergeTaskStatus,
  nextBalance,
  realBalance,
  warehouseRemovalBlocker,
} from './warehouse-removal.util';

describe('quitar almacén', () => {
  it('solo lo impide no tener a dónde mover', () => {
    expect(warehouseRemovalBlocker('Racks', 5, 2)).toBeNull();
    expect(warehouseRemovalBlocker('Racks', 0, 0)).toBeNull();
    expect(warehouseRemovalBlocker('Racks', 1, 0)).toContain('no tiene otro almacén');
  });

  it('junta tareas de surtido sin dar por terminado lo pendiente', () => {
    expect(mergeTaskStatus('pending', 'pending')).toBe('pending');
    expect(mergeTaskStatus('picked', 'pending')).toBe('in_progress');
    expect(mergeTaskStatus('picked', 'short')).toBe('short');
    expect(mergeTaskStatus('cancelled', 'picked')).toBe('picked');
    expect(mergeLineStatus('picked', 'pending')).toBe('pending');
    expect(mergeLineStatus('picked', 'picked')).toBe('picked');
    expect(mergeLineStatus('short', 'picked')).toBe('short');
  });

  it('el kardex sale en cero del viejo y suma en el nuevo al mismo costo', () => {
    const source = { quantity: 10, cost: 250 };
    const cost = averageCost(source);
    expect(cost).toBe(25);
    expect(nextBalance(source, -10, cost)).toEqual({ quantity: 0, cost: 0 });
    expect(nextBalance({ quantity: 5, cost: 100 }, 10, cost)).toEqual({ quantity: 15, cost: 350 });
    expect(nextBalance(undefined, 10, null)).toEqual({ quantity: 10, cost: null });
    expect(nextBalance(realBalance(3.3, 1.5), -3.3, 1.5)).toEqual({ quantity: 0, cost: 0 });
    expect(averageCost({ quantity: 0, cost: 0 })).toBeNull();
  });
});
