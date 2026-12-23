"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pendingSaleDebt = pendingSaleDebt;
exports.reconcilePendingSale = reconcilePendingSale;
const customer_debt_ledger_movement_type_enum_1 = require("../../../entities/accounting/customer-debt-ledger-movement-type.enum");
const credit_note_util_1 = require("../../sales-orders/utils/credit-note.util");
const customer_debt_ledger_util_1 = require("./customer-debt-ledger.util");
function pendingSaleDebt(order, paid) {
    if (order.payment_status !== 'Pendiente' || order.general_status === 'Cancelada')
        return 0;
    return (0, credit_note_util_1.splitCreditNoteEffect)({
        orderTotal: (0, customer_debt_ledger_util_1.roundDebtMoney)(Number(order.total || 0) - (0, customer_debt_ledger_util_1.advanceCoveredAmount)(order)),
        amountPaid: paid,
        creditNotesTotal: Number(order.credit_notes || 0),
    }).pendingAfter;
}
function reconcilePendingSale(order, movements, paid, createCharge) {
    if (order.general_status === 'Cancelada') {
        const last = movements[movements.length - 1];
        return last && Number(last.order_balance_after || 0) <= 0.009 ? movements : [];
    }
    const isCharge = (row) => row.movement_type === customer_debt_ledger_movement_type_enum_1.CustomerDebtLedgerMovementType.CHARGE;
    const others = movements.filter((row) => !isCharge(row) && row.movement_type !== customer_debt_ledger_movement_type_enum_1.CustomerDebtLedgerMovementType.CHARGE_REVERSAL);
    const applied = others.reduce((sum, row) => sum + Number(row.amount_delta || 0), 0);
    const charge = (0, customer_debt_ledger_util_1.roundDebtMoney)(pendingSaleDebt(order, paid) - applied);
    if (charge <= 0.009)
        return [];
    let balance = 0;
    return [{ ...(movements.find(isCharge) ?? createCharge()), amount_delta: charge }, ...others].map((row) => {
        balance = (0, customer_debt_ledger_util_1.clampDebtMoney)(balance + Number(row.amount_delta || 0));
        return { ...row, order_balance_after: balance };
    });
}
//# sourceMappingURL=pending-sale-debt.util.js.map