import { InventoryBatch } from '../../../entities/purchase-orders/inventory-batch.entity';
import { InventoryTransfer } from '../../../entities/inventory/inventory-transfer.entity';
import { InventoryTransferService } from './inventory-transfer.service';

describe('InventoryTransferService.receive', () => {
  const setup = (lines: Array<{ id: string; batch: string; quantity: number }>) => {
    // El origen vendió después del envío: la devolución debe sumarse a lo que hay ahora.
    const batches: Record<string, any> = {
      a: { id: 'a', product_id: 'p', warehouse_id: 'w1', uom_id: 'u', available_quantity: '7.500' },
    };
    const transfer: any = {
      id: 't', tenant_id: 'org', folio: 'TRF-1', status: 'pending', source_warehouse_id: 'w1', destination_warehouse_id: 'w2',
    };
    const stored = lines.map((line) => ({
      id: line.id,
      quantity: line.quantity,
      source_inventory_batch_id: line.batch,
      source_inventory_batch: { ...batches[line.batch] },
    }));
    const manager: any = {
      createQueryBuilder: (entity: unknown) => {
        let id = '';
        const qb: any = {
          where: (_: string, params: { id: string }) => ((id = params.id), qb),
          andWhere: () => qb,
          setLock: () => qb,
          getOne: async () => (entity === InventoryTransfer ? transfer : { ...batches[id] }),
        };
        return qb;
      },
      find: async () => stored,
      findOne: async (_: unknown, { where }: any) => ({ id: where.id, billing_branch_id: 'b' }),
      create: (_: unknown, value: any) => value,
      save: async (entity: unknown, value: any) => {
        if (entity === InventoryBatch) batches[value.id] = value;
        return value;
      },
    };
    const qr: any = {
      manager, connect: jest.fn(), startTransaction: jest.fn(), commitTransaction: jest.fn(), rollbackTransaction: jest.fn(), release: jest.fn(),
    };
    const append = jest.fn();
    const service = new InventoryTransferService(
      {} as any, {} as any, {} as any, {} as any, {} as any,
      { generateBatchNumber: async () => 'D-1' } as any,
      {} as any,
      { append } as any,
      { resolveFromBatchId: async () => ({ unitCostMxn: 10, unitSalePriceMxn: null }) } as any,
      { createQueryRunner: () => qr } as any,
    );
    jest.spyOn(service, 'findById').mockResolvedValue({} as any);
    return { service, batches, transfer, append, qr };
  };
  const receive = (service: InventoryTransferService, lines: Array<[string, number]>) =>
    service.receive('t', { lines: lines.map(([id, quantity_received]) => ({ id, quantity_received })) } as any, 'org', 'user');

  it('lo que falta regresa al lote de origen y queda en el kardex', async () => {
    const { service, batches, transfer, append } = setup([{ id: 'l1', batch: 'a', quantity: 20 }]);
    await receive(service, [['l1', 15]]);
    expect(batches.a.available_quantity).toBe(12.5);
    expect(transfer.status).toBe('received_with_difference');
    const moves = append.mock.calls.map(([move]) => [move.warehouseId, move.quantityDelta]);
    expect(moves).toEqual([['w2', 15], ['w1', 5]]);
  });

  it('dos líneas del mismo lote devuelven las dos', async () => {
    const { service, batches } = setup([{ id: 'l1', batch: 'a', quantity: 10 }, { id: 'l2', batch: 'a', quantity: 4 }]);
    await receive(service, [['l1', 8], ['l2', 0]]);
    expect(batches.a.available_quantity).toBe(13.5);
  });

  it('completa: el origen no cambia', async () => {
    const { service, batches, transfer, append } = setup([{ id: 'l1', batch: 'a', quantity: 20 }]);
    await receive(service, [['l1', 20]]);
    expect(batches.a.available_quantity).toBe('7.500');
    expect(transfer.status).toBe('received');
    expect(append).toHaveBeenCalledTimes(1);
  });

  it('recibir de más se rechaza sin mover nada', async () => {
    const { service, batches, qr } = setup([{ id: 'l1', batch: 'a', quantity: 20 }]);
    await expect(receive(service, [['l1', 21]])).rejects.toThrow('No se puede recibir más');
    expect(batches.a.available_quantity).toBe('7.500');
    expect(qr.commitTransaction).not.toHaveBeenCalled();
  });
});
