import { CustomerDebtLedgerMovementType as Type } from '../../../entities/accounting/customer-debt-ledger-movement-type.enum';
import { PendingSaleOrder, pendingSaleDebt, reconcilePendingSale } from './pending-sale-debt.util';

describe('deuda de ventas pendientes sin marcar a crédito', () => {
  const order = (over: Partial<PendingSaleOrder> = {}): PendingSaleOrder => ({
    total: 1000,
    payment_status: 'Pendiente',
    general_status: 'Surtida',
    credit_notes: 0,
    ...over,
  });
  const move = (movement_type: Type, amount_delta: number, order_balance_after = 0) => ({
    movement_type,
    amount_delta,
    order_balance_after,
  });
  const newCharge = () => move(Type.CHARGE, 0);
  const summary = (rows: ReturnType<typeof move>[]) =>
    rows.map((row) => [row.movement_type, row.amount_delta, row.order_balance_after]);

  it('resta anticipo, abonos y notas de crédito', () => {
    expect(pendingSaleDebt(order(), 0)).toBe(1000);
    expect(pendingSaleDebt(order({ advance_paid: 300, credit_notes: 100 }), 200)).toBe(400);
    expect(pendingSaleDebt(order({ payment_status: 'Pagado' }), 0)).toBe(0);
    expect(pendingSaleDebt(order({ general_status: 'Cancelada' }), 0)).toBe(0);
  });

  it('crea el cargo cuando el libro no lo tiene', () => {
    expect(summary(reconcilePendingSale(order({ total: 112.33 }), [], 0, newCharge))).toEqual([
      [Type.CHARGE, 112.33, 112.33],
    ]);
  });

  it('usa el importe actual si la orden se editó después del cargo', () => {
    const rows = reconcilePendingSale(
      order({ total: 4761.47 }),
      [move(Type.CHARGE, 284481.47, 284481.47)],
      0,
      newCharge,
    );
    expect(summary(rows)).toEqual([[Type.CHARGE, 4761.47, 4761.47]]);
    const raised = reconcilePendingSale(order(), [move(Type.CHARGE, 600, 600)], 0, newCharge);
    expect(summary(raised)).toEqual([[Type.CHARGE, 1000, 1000]]);
  });

  it('conserva los abonos y deja el saldo pendiente', () => {
    const rows = reconcilePendingSale(order(), [move(Type.PAYMENT, -250)], 250, newCharge);
    expect(summary(rows)).toEqual([
      [Type.CHARGE, 1000, 1000],
      [Type.PAYMENT, -250, 750],
    ]);
  });

  it('no resta dos veces lo no entregado', () => {
    const rows = reconcilePendingSale(
      order({ total: 800 }),
      [move(Type.CHARGE, 1000, 1000), move(Type.CHARGE_REVERSAL, -200, 800)],
      0,
      newCharge,
    );
    expect(summary(rows)).toEqual([[Type.CHARGE, 800, 800]]);
  });

  it('una orden pagada queda en cero y una cancelada no debe', () => {
    const history = [move(Type.CHARGE, 1000, 1000), move(Type.PAYMENT, -1000, 0)];
    const paid = reconcilePendingSale(order({ payment_status: 'Pagado' }), history, 1000, newCharge);
    expect(paid[paid.length - 1].order_balance_after).toBe(0);
    expect(
      reconcilePendingSale(
        order({ general_status: 'Cancelada' }),
        [move(Type.CHARGE, 1000, 1000)],
        0,
        newCharge,
      ),
    ).toEqual([]);
  });
});
