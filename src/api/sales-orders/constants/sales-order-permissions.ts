import { RequiredPermission } from '../../rbac/decorators/require-permissions.decorator';

/** Convierte «entidad:Acción» en permisos; en cada lista basta con tener uno. */
const anyOf = (...codes: string[]): RequiredPermission[] =>
  codes.map((code) => {
    const [entityType, action] = code.split(':');
    return { entityType, action };
  });

const SELL = ['sales_orders:write', 'sales_orders:Create', 'sales_orders:Update'];
const CASHIER = ['PosShift:Create', 'PosShift:Update'];
const DELIVERY = [...SELL, 'Shipping:Update', 'Planner:Update'];

/** Quién puede hacer cada cosa en una orden de venta. Ver docs/API_SALES_ORDER_PERMISSIONS.md */
export const ORDER_ACCESS = {
  /** Consultar órdenes, tickets y documentos: cualquier área que trabaja con ellas. */
  read: anyOf(
    'sales_orders:Read',
    ...SELL,
    'customer_sales:Read',
    'Quotation:Read',
    'Accounting:Read',
    'Payment:Leer',
    'electronic_invoices:Read',
    'purchase_orders:Read',
    'POS:Read',
    'POS:ReturnToSales',
    'PosShift:Read',
    ...CASHIER,
    'Shipping:Read',
    'Planner:Read',
    'WarehouseControl:Read',
    'DeliveryBilling:Read',
  ),
  /** Crear, clonar y editar la orden y sus renglones. */
  sell: anyOf(...SELL),
  /** Fecha de entrega y reposiciones. */
  delivery: anyOf(...DELIVERY),
  /** Apartar, surtir y mandar a Mesa de Control. */
  operate: anyOf(...DELIVERY, 'WarehouseControl:Update'),
  /** Marcar para envío, también desde Caja. */
  shipping: anyOf(...DELIVERY, 'Shipping:Create', 'POS:ReturnToSales', ...CASHIER),
  notes: anyOf(...DELIVERY, 'WarehouseControl:Update', 'Accounting:ManageReceivables', ...CASHIER),
  collection: anyOf(...SELL, 'POS:ReturnToSales', ...CASHIER),
  specialOrder: anyOf(...SELL, 'purchase_orders:create', 'purchase_orders:update'),
  /** Además aplica la regla «Cancelar con autorización» de la organización. */
  cancel: anyOf(...SELL, 'sales_orders:delete', 'sales_orders:reject'),
  registerPayment: anyOf(...SELL, 'Payment:Crear', 'Accounting:ManageReceivables', ...CASHIER),
  deletePayment: anyOf('Payment:Eliminar', 'sales_orders:delete'),
  stamp: anyOf('electronic_invoices:Stamp'),
  /** El anticipo lo factura también quien vende. */
  stampAdvance: anyOf('electronic_invoices:Stamp', ...SELL),
  cancelInvoice: anyOf('electronic_invoices:Cancel'),
  syncInvoice: anyOf('electronic_invoices:SyncSat', 'electronic_invoices:Stamp', 'electronic_invoices:Cancel'),
  sendInvoice: anyOf('electronic_invoices:Read', 'Accounting:ManageReceivables', ...SELL),
  invoiceTemplate: anyOf('electronic_invoices:Stamp', 'sales_orders:Update'),
};

/** Convertir una cotización crea una orden. */
export const QUOTATION_CONVERT_ACCESS = anyOf('Quotation:Convert', ...SELL, ...CASHIER);
