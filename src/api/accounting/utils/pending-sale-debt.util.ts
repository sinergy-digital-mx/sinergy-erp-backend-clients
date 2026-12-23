import { CustomerDebtLedgerMovementType } from '../../../entities/accounting/customer-debt-ledger-movement-type.enum';
import { splitCreditNoteEffect } from '../../sales-orders/utils/credit-note.util';
import {
  advanceCoveredAmount,
  clampDebtMoney,
  DebtAdvanceCoverage,
  roundDebtMoney,
} from './customer-debt-ledger.util';

/**
 * Orden que no se marcó a crédito, de un cliente que sí tiene crédito activo.
 * Mientras siga pendiente es deuda, igual que en Cuentas por cobrar.
 */
export type PendingSaleOrder = DebtAdvanceCoverage & {
  total: number | string;
  payment_status: string | null;
  general_status: string | null;
  credit_notes: number | string | null;
};

export type PendingSaleMovement = {
  movement_type: CustomerDebtLedgerMovementType;
  amount_delta: number | string;
  order_balance_after: number | string;
};

/** Lo que la orden debe hoy: total, menos anticipo, abonos y notas de crédito. */
export function pendingSaleDebt(order: PendingSaleOrder, paid: number): number {
  if (order.payment_status !== 'Pendiente' || order.general_status === 'Cancelada') return 0;
  return splitCreditNoteEffect({
    orderTotal: roundDebtMoney(Number(order.total || 0) - advanceCoveredAmount(order)),
    amountPaid: paid,
    creditNotesTotal: Number(order.credit_notes || 0),
  }).pendingAfter;
}

/**
 * Cuadra los movimientos de una orden contra lo que debe hoy.
 * El cargo del libro puede faltar o traer el importe de antes de editar la orden, así que se
 * recalcula. Lo no entregado ya viene descontado del total y por eso no se resta otra vez.
 */
export function reconcilePendingSale<T extends PendingSaleMovement>(
  order: PendingSaleOrder,
  movements: T[],
  paid: number,
  createCharge: () => T,
): T[] {
  if (order.general_status === 'Cancelada') {
    const last = movements[movements.length - 1];
    return last && Number(last.order_balance_after || 0) <= 0.009 ? movements : [];
  }

  const isCharge = (row: T) => row.movement_type === CustomerDebtLedgerMovementType.CHARGE;
  const others = movements.filter(
    (row) =>
      !isCharge(row) && row.movement_type !== CustomerDebtLedgerMovementType.CHARGE_REVERSAL,
  );
  const applied = others.reduce((sum, row) => sum + Number(row.amount_delta || 0), 0);
  const charge = roundDebtMoney(pendingSaleDebt(order, paid) - applied);
  if (charge <= 0.009) return [];

  let balance = 0;
  return [{ ...(movements.find(isCharge) ?? createCharge()), amount_delta: charge }, ...others].map(
    (row) => {
      balance = clampDebtMoney(balance + Number(row.amount_delta || 0));
      return { ...row, order_balance_after: balance };
    },
  );
}
