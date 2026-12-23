import { CustomerDebtLedgerMovementType } from '../../../entities/accounting/customer-debt-ledger-movement-type.enum';
import { DebtAdvanceCoverage } from './customer-debt-ledger.util';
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
export declare function pendingSaleDebt(order: PendingSaleOrder, paid: number): number;
export declare function reconcilePendingSale<T extends PendingSaleMovement>(order: PendingSaleOrder, movements: T[], paid: number, createCharge: () => T): T[];
