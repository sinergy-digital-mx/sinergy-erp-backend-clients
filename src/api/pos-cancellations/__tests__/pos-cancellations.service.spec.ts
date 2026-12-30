import { ForbiddenException } from '@nestjs/common';
import { PosCancellationsService } from '../pos-cancellations.service';

const seller = { id: 'u1', tenant_id: 't1', permissions: ['sales_orders:read'] };
const manager = { id: 'u2', tenant_id: 't1', permissions: ['sales_orders:read', 'sales_orders:delete'] };

function setup(required: boolean, pending: object | null = null) {
  const repo = {
    findOne: jest.fn().mockResolvedValue(pending),
    create: jest.fn((row) => row),
    save: jest.fn(async (row) => row),
    update: jest.fn(),
  };
  const settings = { get: jest.fn().mockResolvedValue({ cancel_needs_approval: required }) };
  const dataSource = {
    query: jest.fn(async (sql: string) => {
      if (sql.includes('pos_daily_shifts')) return [{ id: 'shift-1' }];
      if (sql.includes('FROM pos_cancellation_requests')) return [{ id: 'r1', sales_order_id: 'so-1', amount: '10', collected: '1' }];
      return [{ folio: 'OSV-1', total: '10.00', general_status: 'Creada', billing_branch_id: 'b1' }];
    }),
  };
  return { repo, service: new PosCancellationsService(repo as never, settings as never, dataSource as never) };
}

describe('PosCancellationsService', () => {
  it('sin la regla todo sigue igual y no deja registro', async () => {
    const { service, repo } = setup(false);
    await expect(service.assertCanCancel(seller)).resolves.toBeUndefined();
    await service.recordCancelled(seller, { sales_order_id: 'so-1' });
    expect(repo.save).not.toHaveBeenCalled();
    expect(await service.policy(seller, { sales_order_id: 'so-1' })).toEqual({ approval_required: false, can_cancel: true, pending: null });
  });

  it('con la regla el vendedor no cancela y el gerente sí', async () => {
    const { service } = setup(true);
    await expect(service.assertCanCancel(seller)).rejects.toThrow(ForbiddenException);
    await expect(service.assertCanCancel(manager)).resolves.toBeUndefined();
    await expect(service.reject(seller, 'r1')).rejects.toThrow(ForbiddenException);
  });

  it('pedir dos veces no duplica la solicitud', async () => {
    const first = setup(true);
    await first.service.request(seller, { sales_order_id: 'so-1' }, ' ya no lo quiere ');
    expect(first.repo.save).toHaveBeenCalledWith(expect.objectContaining({ reason: 'ya no lo quiere', status: 'pending', requested_by: 'u1' }));
    const second = setup(true, { id: 'r1' });
    await second.service.request(seller, { sales_order_id: 'so-1' });
    expect(second.repo.save).not.toHaveBeenCalled();
  });

  it('al cancelar cierra la pendiente y la liga al corte abierto', async () => {
    const { service, repo } = setup(true, { id: 'r1', requested_by: 'u1', status: 'pending' });
    await service.recordCancelled(manager, { sales_order_id: 'so-1' });
    expect(repo.save).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'r1', requested_by: 'u1', resolved_by: 'u2', status: 'approved', pos_daily_shift_id: 'shift-1' }),
    );
  });
});
