"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.plural = exports.CLOSED_ORDER_STATUSES = void 0;
exports.warehouseRemovalBlocker = warehouseRemovalBlocker;
exports.mergeTaskStatus = mergeTaskStatus;
exports.mergeLineStatus = mergeLineStatus;
exports.averageCost = averageCost;
exports.realBalance = realBalance;
exports.nextBalance = nextBalance;
exports.CLOSED_ORDER_STATUSES = ['Surtida', 'Entregada', 'Cancelada'];
const plural = (total, one, many) => `${total} ${total === 1 ? one : many}`;
exports.plural = plural;
function warehouseRemovalBlocker(name, dependencies, destinations) {
    if (dependencies > 0 && destinations === 0) {
        return `"${name}" tiene registros por mover y la sucursal no tiene otro almacén activo con prefijo. Crea uno y guarda la sucursal primero.`;
    }
    return null;
}
const DONE = ['picked', 'short'];
function mergeTaskStatus(a, b) {
    if (a === b || b === 'cancelled')
        return a;
    if (a === 'cancelled')
        return b;
    if (DONE.includes(a) && DONE.includes(b))
        return 'short';
    return 'in_progress';
}
function mergeLineStatus(a, b) {
    if (a === b || b === 'cancelled')
        return a;
    if (a === 'cancelled')
        return b;
    return DONE.includes(a) && DONE.includes(b) ? 'short' : 'pending';
}
const qty = (value) => parseFloat(value.toFixed(3));
const money = (value) => parseFloat(value.toFixed(4));
function averageCost(balance) {
    return balance?.cost && balance.quantity > 0 ? money(balance.cost / balance.quantity) : null;
}
function realBalance(quantity, unitCost) {
    return { quantity: qty(quantity), cost: unitCost == null ? null : money(quantity * unitCost) };
}
function nextBalance(previous, delta, unitCost) {
    const quantity = qty((previous?.quantity ?? 0) + delta);
    if (unitCost == null)
        return { quantity, cost: previous?.cost ?? null };
    return { quantity, cost: quantity === 0 ? 0 : money((previous?.cost ?? 0) + delta * unitCost) };
}
//# sourceMappingURL=warehouse-removal.util.js.map