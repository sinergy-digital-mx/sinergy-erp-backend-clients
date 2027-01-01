/**
 * Qué se borra al limpiar los datos de prueba y en qué orden: primero lo que depende de otra tabla.
 * `where` siempre queda limitado a la organización; cada `?` es su id.
 */
export type ResetGroup =
  | 'shipments'
  | 'audits'
  | 'transfers'
  | 'sales_orders'
  | 'purchase_orders'
  | 'inventory'
  | 'quotations_and_shifts';

export type ResetStep = {
  group: ResetGroup;
  table: string;
  where: string;
  /** La tabla que se cuenta en pantalla para el grupo. */
  counted?: boolean;
  /** Bitácoras técnicas: se borran, pero no van en el respaldo. */
  skipBackup?: boolean;
};

const OWN = 'tenant_id = ?';
const childOf = (column: string, parent: string) => `${column} IN (SELECT id FROM ${parent} WHERE ${OWN})`;

/**
 * CFDI de prueba: sin folio fiscal o sellado con un certificado de pruebas del SAT (3000… / 2000…).
 * Todo lo demás se trata como factura real y se conserva.
 */
export const TEST_INVOICE_SQL = `(uuid IS NULL OR COALESCE(sat_certificate_number, '') LIKE '3000%' OR COALESCE(sat_certificate_number, '') LIKE '2000%')`;

const testInvoices = (scope: string) => `${OWN} AND ${TEST_INVOICE_SQL} AND ${scope}`;
const invoiceSteps = (group: ResetGroup, scope: string): ResetStep[] => {
  const where = testInvoices(scope);
  const child = `electronic_invoice_id IN (SELECT id FROM electronic_invoices WHERE ${where})`;
  return [
    { group, table: 'electronic_invoice_sync_logs', where: child, skipBackup: true },
    { group, table: 'electronic_invoice_orders', where: child },
    { group, table: 'electronic_invoices', where },
  ];
};

const ORDER_LINES = childOf('sales_order_id', 'inv_s_sales_orders');
const PURCHASE = childOf('purchase_order_batch_id', 'inv_s_purchase_order_batch');
const QUOTATION = childOf('quotation_id', 'inv_s_quotations');

export const RESET_STEPS: ResetStep[] = [
  { group: 'shipments', table: 'shipping_driver_notices', where: OWN },
  { group: 'shipments', table: 'planner_placements', where: OWN },
  { group: 'shipments', table: 'planner_shipments', where: OWN },
  { group: 'shipments', table: 'shipping_stop_lines', where: OWN },
  { group: 'shipments', table: 'shipping_documents', where: OWN },
  { group: 'shipments', table: 'shipping_stops', where: OWN },
  { group: 'shipments', table: 'shipping_inventory_transfers', where: OWN },
  { group: 'shipments', table: 'shippings', where: OWN, counted: true },

  { group: 'audits', table: 'inv_s_inventory_audit_lines', where: childOf('inventory_audit_id', 'inv_s_inventory_audits') },
  { group: 'audits', table: 'inv_s_inventory_audits', where: OWN, counted: true },

  { group: 'transfers', table: 'inv_s_inventory_transfer_lines', where: childOf('inventory_transfer_id', 'inv_s_inventory_transfers') },
  { group: 'transfers', table: 'inv_s_inventory_transfers', where: OWN, counted: true },

  { group: 'sales_orders', table: 'order_documents', where: OWN },
  { group: 'sales_orders', table: 'sales_order_redelivery_lines', where: childOf('redelivery_id', 'sales_order_redeliveries') },
  { group: 'sales_orders', table: 'sales_order_redeliveries', where: OWN },
  { group: 'sales_orders', table: 'sales_order_delivery_drops', where: OWN },
  { group: 'sales_orders', table: 'credit_note_requests', where: OWN },
  { group: 'sales_orders', table: 'control_desk_pick_lines', where: OWN },
  { group: 'sales_orders', table: 'control_desk_pick_tasks', where: OWN },
  { group: 'sales_orders', table: 'control_desk_jobs', where: OWN },
  { group: 'sales_orders', table: 'customer_credit_ledger', where: ORDER_LINES },
  { group: 'sales_orders', table: 'acc_customer_debt_ledger', where: ORDER_LINES },
  { group: 'sales_orders', table: 'pos_shift_abonos', where: ORDER_LINES },
  { group: 'sales_orders', table: 'pos_sale_collections', where: ORDER_LINES },
  { group: 'sales_orders', table: 'pos_cancellation_requests', where: ORDER_LINES },
  { group: 'sales_orders', table: 'inv_s_sales_order_payment_documents', where: OWN },
  { group: 'sales_orders', table: 'inv_s_sales_order_payments', where: OWN },
  { group: 'sales_orders', table: 'acc_receivable_payments', where: OWN },
  { group: 'sales_orders', table: 'inv_s_sales_order_invoice_emails', where: OWN },
  { group: 'sales_orders', table: 'inv_s_sales_order_documents', where: ORDER_LINES },
  { group: 'sales_orders', table: 'global_invoice_orders', where: ORDER_LINES },
  { group: 'sales_orders', table: 'global_invoice_auto_runs', where: OWN },
  { group: 'sales_orders', table: 'global_invoices', where: OWN },
  ...invoiceSteps('sales_orders', `source_module <> 'quotations'`),
  { group: 'sales_orders', table: 'background_process_logs', where: `${OWN} AND sales_order_id IS NOT NULL`, skipBackup: true },
  {
    group: 'sales_orders',
    table: 'inv_s_sales_order_batch_allocations',
    where: `sales_order_detail_id IN (SELECT d.id FROM inv_s_sales_order_details d JOIN inv_s_sales_orders o ON o.id = d.sales_order_id WHERE o.tenant_id = ?)`,
  },
  { group: 'sales_orders', table: 'inv_s_sales_order_details', where: ORDER_LINES },
  { group: 'sales_orders', table: 'inv_s_sales_orders', where: OWN, counted: true },

  { group: 'purchase_orders', table: 'vendor_credit_ledger', where: `${OWN} AND purchase_order_id IS NOT NULL` },
  { group: 'purchase_orders', table: 'inv_s_purchase_order_receptions', where: OWN },
  { group: 'purchase_orders', table: 'inv_s_purchase_order_landed_cost_line', where: OWN },
  { group: 'purchase_orders', table: 'inv_s_purchase_order_payments', where: OWN },
  { group: 'purchase_orders', table: 'inv_s_purchase_order_documents', where: PURCHASE },
  { group: 'purchase_orders', table: 'inv_s_purchase_order_activities', where: OWN },
  { group: 'purchase_orders', table: 'inv_s_purchase_order_batch_detail', where: PURCHASE },
  { group: 'purchase_orders', table: 'inv_s_purchase_order_batch', where: OWN, counted: true },

  { group: 'inventory', table: 'inv_s_waste_records', where: OWN },
  { group: 'inventory', table: 'inv_s_inventory_adjustment_lines', where: childOf('inventory_adjustment_id', 'inv_s_inventory_adjustments') },
  { group: 'inventory', table: 'inv_s_inventory_adjustments', where: OWN },
  { group: 'inventory', table: 'inv_s_stock_ledger', where: OWN },
  { group: 'inventory', table: 'inv_s_batches', where: OWN, counted: true },

  ...invoiceSteps('quotations_and_shifts', `source_module = 'quotations'`),
  { group: 'quotations_and_shifts', table: 'advance_shift_payments', where: OWN },
  { group: 'quotations_and_shifts', table: 'pos_cancellation_requests', where: OWN },
  { group: 'quotations_and_shifts', table: 'inv_s_quotation_emails', where: OWN },
  { group: 'quotations_and_shifts', table: 'inv_s_quotation_documents', where: QUOTATION },
  { group: 'quotations_and_shifts', table: 'inv_s_quotation_details', where: QUOTATION },
  { group: 'quotations_and_shifts', table: 'inv_s_quotations', where: OWN, counted: true },
  { group: 'quotations_and_shifts', table: 'pos_partial_shift_denominations', where: `partial_shift_id IN (SELECT p.id FROM pos_partial_shifts p JOIN pos_daily_shifts s ON s.id = p.daily_shift_id WHERE s.tenant_id = ?)` },
  { group: 'quotations_and_shifts', table: 'pos_partial_shifts', where: childOf('daily_shift_id', 'pos_daily_shifts') },
  { group: 'quotations_and_shifts', table: 'pos_cash_outflows', where: OWN },
  { group: 'quotations_and_shifts', table: 'pos_credit_payments', where: OWN },
  { group: 'quotations_and_shifts', table: 'pos_daily_shifts', where: OWN, counted: true },
  { group: 'quotations_and_shifts', table: 'pos_sessions', where: OWN },
];

/** Referencias sin llave foránea que quedarían apuntando a órdenes borradas. */
export const RESET_DETACH_SQL = [
  `UPDATE inv_s_quotations SET converted_to_sales_order_id = NULL WHERE tenant_id = ?`,
  `UPDATE advance_shift_payments SET sales_order_id = NULL, sales_order_payment_id = NULL WHERE tenant_id = ?`,
  `UPDATE sat_received_invoices SET purchase_order_id = NULL, purchase_order_document_id = NULL WHERE tenant_id = ?`,
];

export function resetSteps(includeQuotations: boolean): ResetStep[] {
  return RESET_STEPS.filter((step) => includeQuotations || step.group !== 'quotations_and_shifts');
}
