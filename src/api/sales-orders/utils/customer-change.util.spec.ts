import { customerChangeBlock, CustomerChangeFacts } from './customer-change.util';

const open: CustomerChangeFacts = {
  type: 'MANUAL', status: 'Creada', paymentStatus: 'Pendiente', payments: 0, invoices: 0, documents: 0, stops: 0,
};

describe('cambiar el cliente de una orden', () => {
  it('se puede en una orden sin pagos, factura, remisión ni envío', () => {
    expect(customerChangeBlock(open)).toBeNull();
    expect(customerChangeBlock({ ...open, status: 'En Selección' })).toBeNull();
  });

  it.each([
    [{ type: 'POS' }, 'punto de venta'],
    [{ status: 'En camino' }, 'En camino'],
    [{ payments: 1 }, 'pagos'],
    [{ paymentStatus: 'Parcial' }, 'pagos'],
    [{ invoices: 1 }, 'factura'],
    [{ documents: 1 }, 'remisión'],
    [{ stops: 1 }, 'envío'],
  ])('se bloquea con %p', (change, reason) => {
    expect(customerChangeBlock({ ...open, ...change } as CustomerChangeFacts)).toContain(reason);
  });
});
