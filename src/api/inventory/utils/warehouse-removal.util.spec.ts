import { MAX_REMOVAL_BATCHES, warehouseRemovalBlocker } from './warehouse-removal.util';

const base = { batches: 5, open_transfers: 0, open_orders: 0, destinations: 2 };

describe('warehouseRemovalBlocker', () => {
  it('deja quitarlo si hay a dónde mover la existencia', () => {
    expect(warehouseRemovalBlocker('Racks', base)).toBeNull();
  });
  it('sin existencia no necesita destino', () => {
    expect(warehouseRemovalBlocker('Racks', { ...base, batches: 0, destinations: 0 })).toBeNull();
  });
  it('dice los folios que lo impiden', () => {
    expect(
      warehouseRemovalBlocker('Racks', { ...base, open_transfers: 1, transfer_folios: ['TRF-000170'] }),
    ).toContain('sin recibir (TRF-000170).');
    expect(
      warehouseRemovalBlocker('Racks', { ...base, open_orders: 5, order_folios: ['OSV-1', 'OSV-2'] }),
    ).toContain('(OSV-1, OSV-2…)');
  });
  it('avisa de órdenes apartadas, transferencias abiertas, tope de lotes y falta de destino', () => {
    expect(warehouseRemovalBlocker('Racks', { ...base, open_orders: 1 })).toContain('1 orden de venta');
    expect(warehouseRemovalBlocker('Racks', { ...base, open_transfers: 2 })).toContain('2 transferencias');
    expect(warehouseRemovalBlocker('Racks', { ...base, batches: MAX_REMOVAL_BATCHES + 1 })).toContain('por partes');
    expect(warehouseRemovalBlocker('Racks', { ...base, destinations: 0 })).toContain('no tiene otro almacén');
  });
});
