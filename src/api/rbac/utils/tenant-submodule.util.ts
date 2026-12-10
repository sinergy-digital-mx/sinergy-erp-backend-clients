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
/** Sobreventa: vender más de lo que hay; lo que falta va en otra orden y Compras recibe el aviso. */
export const OVERSELL_SUBMODULE = 'oversell';
