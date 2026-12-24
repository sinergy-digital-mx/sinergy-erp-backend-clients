import { ConflictException } from '@nestjs/common';
import { WAREHOUSE_USAGE_COLUMNS, assertWarehousesRemovable, findWarehousesInUse } from './warehouse-usage.util';

const rack = { id: 'w1', name: 'Racks' };
const front = { id: 'w2', name: 'Enfrente' };

describe('warehouse-usage', () => {
  it('sin almacenes no consulta la base', async () => {
    const query = jest.fn();
    expect((await findWarehousesInUse(query, [])).size).toBe(0);
    await assertWarehousesRemovable(query, []);
    expect(query).not.toHaveBeenCalled();
  });

  it('revisa todas las tablas con historia', async () => {
    const query = jest.fn().mockResolvedValue([{ id: 'w1' }]);
    expect(await findWarehousesInUse(query, ['w1', 'w2'])).toEqual(new Set(['w1']));
    const [sql, params] = query.mock.calls[0];
    for (const [table, column] of WAREHOUSE_USAGE_COLUMNS) expect(sql).toContain(`${table} t WHERE t.${column}`);
    expect(params).toEqual(['w1', 'w2']);
  });

  it('deja borrar los que no tienen movimientos', async () => {
    await expect(assertWarehousesRemovable(jest.fn().mockResolvedValue([]), [rack])).resolves.toBeUndefined();
  });

  it('rechaza con el nombre de los que están en uso', async () => {
    const one = assertWarehousesRemovable(jest.fn().mockResolvedValue([{ id: 'w2' }]), [rack, front]);
    await expect(one).rejects.toBeInstanceOf(ConflictException);
    await expect(one).rejects.toThrow('No se puede eliminar el almacén "Enfrente"');
    await expect(
      assertWarehousesRemovable(jest.fn().mockResolvedValue([{ id: 'w1' }, { id: 'w2' }]), [rack, front]),
    ).rejects.toThrow('"Racks", "Enfrente"');
  });
});
