"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QUOTATION_CONVERT_ACCESS = exports.ORDER_ACCESS = void 0;
const anyOf = (...codes) => codes.map((code) => {
    const [entityType, action] = code.split(':');
    return { entityType, action };
});
const SELL = ['sales_orders:write', 'sales_orders:Create', 'sales_orders:Update'];
const CASHIER = ['PosShift:Create', 'PosShift:Update'];
const DELIVERY = [...SELL, 'Shipping:Update', 'Planner:Update'];
exports.ORDER_ACCESS = {
    read: anyOf('sales_orders:Read', ...SELL, 'customer_sales:Read', 'Quotation:Read', 'Accounting:Read', 'Payment:Leer', 'electronic_invoices:Read', 'purchase_orders:Read', 'POS:Read', 'POS:ReturnToSales', 'PosShift:Read', ...CASHIER, 'Shipping:Read', 'Planner:Read', 'WarehouseControl:Read', 'DeliveryBilling:Read'),
    sell: anyOf(...SELL),
    delivery: anyOf(...DELIVERY),
    operate: anyOf(...DELIVERY, 'WarehouseControl:Update'),
    shipping: anyOf(...DELIVERY, 'Shipping:Create', 'POS:ReturnToSales', ...CASHIER),
    notes: anyOf(...DELIVERY, 'WarehouseControl:Update', 'Accounting:ManageReceivables', ...CASHIER),
    collection: anyOf(...SELL, 'POS:ReturnToSales', ...CASHIER),
    specialOrder: anyOf(...SELL, 'purchase_orders:create', 'purchase_orders:update'),
    cancel: anyOf(...SELL, 'sales_orders:delete', 'sales_orders:reject'),
    registerPayment: anyOf(...SELL, 'Payment:Crear', 'Accounting:ManageReceivables', ...CASHIER),
    deletePayment: anyOf('Payment:Eliminar', 'sales_orders:delete'),
    stamp: anyOf('electronic_invoices:Stamp'),
    stampAdvance: anyOf('electronic_invoices:Stamp', ...SELL),
    cancelInvoice: anyOf('electronic_invoices:Cancel'),
    syncInvoice: anyOf('electronic_invoices:SyncSat', 'electronic_invoices:Stamp', 'electronic_invoices:Cancel'),
    sendInvoice: anyOf('electronic_invoices:Read', 'Accounting:ManageReceivables', ...SELL),
    invoiceTemplate: anyOf('electronic_invoices:Stamp', 'sales_orders:Update'),
};
exports.QUOTATION_CONVERT_ACCESS = anyOf('Quotation:Convert', ...SELL, ...CASHIER);
//# sourceMappingURL=sales-order-permissions.js.map