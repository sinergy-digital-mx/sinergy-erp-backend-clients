import { MADERERIA_ORGANIZATION_ID } from './madereria-inventory-import.constants';
import { MadereriaInventoryImportService } from './madereria-inventory-import.service';

const lot = (id: string, product_id: string, available_quantity: string) => ({
  id, product_id, uom_id: 'u', warehouse_id: 'w', batch_number: id, available_quantity,
});

function setup(stock: ReturnType<typeof lot>[], failing: string[] = []) {
  const updates: unknown[] = [];
  const builder: any = {};
  for (const name of ['where', 'andWhere', 'orderBy', 'setLock']) builder[name] = jest.fn(() => builder);
  builder.getMany = jest.fn(async () => stock);
  const manager: any = {
    createQueryBuilder: () => builder,
    update: jest.fn(async (_entity: unknown, where: { id: string }, patch: unknown) => updates.push([where.id, patch])),
    transaction: (run: (m: unknown) => unknown) => run(manager),
  };
  const ledger = { append: jest.fn() };
  const valuation = { resolveFromBatchId: jest.fn(async () => ({ unitCostMxn: 5, unitSalePriceMxn: 9 })) };
  const service: any = new MadereriaInventoryImportService(
    { transaction: (run: (m: unknown) => unknown) => run(manager) } as never,
    {} as never, {} as never, {} as never, {} as never, ledger as never, valuation as never, {} as never,
  );
  service.ensureImportVendor = async () => ({ id: 'v' });
  service.ensurePriceList = async () => ({ id: 'l' });
  service.ensureUomCatalog = async () => ({ idsByKey: new Map(), piezaId: 'u', created: [] });
  service.importRow = async (_m: unknown, ctx: { row: { sku: string } }) => {
    if (failing.includes(ctx.row.sku)) throw new Error('dato malo');
    return `new-${ctx.row.sku}`;
  };
  const run = (stockMode: string) =>
    service.executeImport({
      organizationId: MADERERIA_ORGANIZATION_ID, userId: 'me', warehouse: { id: 'w', name: 'Bodega' },
      rows: [{ sku: 'A', row_number: 2 }, { sku: 'B', row_number: 3 }], stockMode,
    });
  return { run, ledger, updates };
}

describe('Importar inventario: sumar o reemplazar', () => {
  const stock = [lot('old-1', 'p1', '10.500'), lot('old-2', 'p1', '4'), lot('old-3', 'p9', '7'), lot('new-A', 'p1', '20')];

  it('sumar no toca la existencia anterior', async () => {
    const { run, ledger, updates } = setup(stock);
    expect((await run('add')).batches_replaced).toBe(0);
    expect(updates).toEqual([]);
    expect(ledger.append).not.toHaveBeenCalled();
  });

  it('reemplazar deja en cero todo lo anterior, no lo recién importado', async () => {
    const { run, ledger, updates } = setup(stock);
    expect((await run('replace')).batches_replaced).toBe(3);
    expect(updates).toEqual(['old-1', 'old-2', 'old-3'].map((id) => [id, { available_quantity: 0 }]));
    const moves = ledger.append.mock.calls.map(([move]) => move);
    expect(moves.map((move) => move.quantityDelta)).toEqual([-10.5, -4, -7]);
    // Mismo producto: un segundo de diferencia para que el saldo se encadene.
    expect(moves[1].occurredAt.getTime() - moves[0].occurredAt.getTime()).toBe(1000);
  });

  it('si un renglón no entra, reemplazar cancela todo; sumar sigue', async () => {
    const replace = setup(stock, ['B']);
    await expect(replace.run('replace')).rejects.toThrow('No se cambió nada: no se pudo guardar fila 3 (B)');
    expect(replace.updates).toEqual([]);
    expect((await setup(stock, ['B']).run('add')).errors).toHaveLength(1);
  });
});
