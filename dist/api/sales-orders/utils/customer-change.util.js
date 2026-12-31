"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.customerChangeBlock = customerChangeBlock;
const OPEN_STATUSES = ['Creada', 'Reservada', 'En Selección'];
function customerChangeBlock(facts) {
    if (facts.type === 'POS')
        return 'Una venta de punto de venta no puede cambiar de cliente.';
    if (!OPEN_STATUSES.includes(facts.status))
        return `La orden está ${facts.status}: ya no se puede cambiar el cliente.`;
    if (facts.payments > 0 || facts.paymentStatus !== 'Pendiente')
        return 'La orden ya tiene pagos: no se puede cambiar el cliente.';
    if (facts.invoices > 0)
        return 'La orden ya tiene factura: cancélala antes de cambiar el cliente.';
    if (facts.documents > 0)
        return 'La orden ya tiene remisión o notificación: no se puede cambiar el cliente.';
    if (facts.stops > 0)
        return 'La orden ya está en un envío: sácala antes de cambiar el cliente.';
    return null;
}
//# sourceMappingURL=customer-change.util.js.map