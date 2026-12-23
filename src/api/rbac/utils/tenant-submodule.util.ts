/**
 * Submódulos (hijos de un módulo, ej. Sobre pedido → Productos).
 * Están prendidos para una organización si su fila en tenant_modules está activa y su padre también.
 * No tienen permisos propios: quién usa la función lo deciden los permisos del módulo padre.
 */
type QueryFn = (sql: string, params: unknown[]) => Promise<Array<Record<string, unknown>>>;

/** Códigos de submódulos prendidos para la organización (van en la sesión como `features`). */
export async function loadEnabledSubmodules(query: QueryFn, tenantId: string): Promise<string[]> {
  const rows = await query(
    `SELECT child.code
     FROM modules child
     INNER JOIN tenant_modules tc ON tc.module_id = child.id AND tc.tenant_id = ? AND tc.is_enabled = 1
     INNER JOIN tenant_modules tp ON tp.module_id = child.parent_module_id AND tp.tenant_id = ? AND tp.is_enabled = 1
     WHERE child.parent_module_id IS NOT NULL`,
    [tenantId, tenantId],
  );
  return rows.map((row) => String(row.code));
}

/** ¿Está prendido este submódulo (y su padre) para la organización? Se consulta en la base, no en el token. */
export async function isSubmoduleEnabled(query: QueryFn, tenantId: string, code: string): Promise<boolean> {
  const rows = await query(
    `SELECT 1
     FROM modules child
     INNER JOIN tenant_modules tc ON tc.module_id = child.id AND tc.tenant_id = ? AND tc.is_enabled = 1
     INNER JOIN tenant_modules tp ON tp.module_id = child.parent_module_id AND tp.tenant_id = ? AND tp.is_enabled = 1
     WHERE child.code = ?
     LIMIT 1`,
    [tenantId, tenantId, code],
  );
  return rows.length > 0;
}

export const SPECIAL_ORDERS_SUBMODULE = 'special_orders';
export const PRODUCT_SIZES_SUBMODULE = 'product_sizes';
/** Flete (hijo de Productos): listas de flete por piezas que se activan por producto. */
export const PRODUCT_FREIGHT_SUBMODULE = 'product_freight';
/** Vender sin inventario (hijo de Punto de venta): las ventas no revisan ni descuentan existencias. */
export const POS_NO_INVENTORY_SUBMODULE = 'pos_no_inventory';
/** Venta directa (hijo de Punto de venta): Registrar venta la marca pagada en efectivo e imprime, sin caja. */
export const POS_DIRECT_SALE_SUBMODULE = 'pos_direct_sale';
/** Cobro de créditos (hijo de Punto de venta): un pago en Caja para varias órdenes a crédito. */
export const POS_CREDIT_PAYMENTS_SUBMODULE = 'pos_credit_payments';
/** Anticipos (hijo de Cotizaciones): factura de anticipo, cobro y aplicación. */
export const ADVANCE_PAYMENTS_SUBMODULE = 'advance_payments';

/**
 * ¿La razón social puede usar anticipos? Hace falta el submódulo Anticipos prendido para la
 * organización y la casilla "Factura de anticipo" de la razón social.
 */
export async function isAdvanceInvoicingEnabled(
  query: QueryFn,
  fiscal: { tenant_id?: string | null; advance_invoicing_enabled?: boolean | number | null } | null | undefined,
): Promise<boolean> {
  if (!fiscal?.advance_invoicing_enabled || !fiscal.tenant_id) return false;
  return isSubmoduleEnabled(query, fiscal.tenant_id, ADVANCE_PAYMENTS_SUBMODULE);
}
