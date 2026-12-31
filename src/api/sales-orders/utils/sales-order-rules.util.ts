/**
 * Reglas propias de cada organización para órdenes de venta.
 * Viven en `sales_order_creation_settings.fields.rules` (JSON): sin fila o sin `rules`, todo queda
 * como siempre. Cada regla nueva debe tener como valor por defecto el comportamiento de hoy.
 */
export interface SalesOrderRules {
  /** Lista: muestra la sucursal (columna y chip). */
  list_branch: boolean;
  /** Lista: muestra el tipo (Inventario / Servicios). */
  list_scope: boolean;
  /** Lista: muestra las notas de la orden. */
  list_notes: boolean;
  /** Lista: fecha y hora de creación («Dec 3 4:32 PM») debajo del folio. */
  list_created_time: boolean;
  /** Lista: columna con la fecha de entrega. */
  list_delivery_date: boolean;
  /** Monto mínimo en MXN: debajo de esto la orden se marca (no se bloquea). null = sin mínimo. */
  min_order_amount: number | null;
  /** Reclamos hasta este importe (MXN) se timbran sin autorización; arriba autoriza Dirección. null = sin autorización. */
  credit_note_free_amount: number | null;
  /** Se puede dejar la cantidad en 0 («por pesar»); Mesa de Control la captura. */
  allow_zero_quantity: boolean;
  /** Pide confirmar antes de guardar un producto con precio 0. */
  confirm_zero_price: boolean;
  /** Guarda como borrador la orden que se cierra sin terminar. */
  keep_drafts: boolean;
  /** Modifica la orden en la misma ventana del alta, también cuando ya está en Mesa de Control. */
  full_edit: boolean;
  /** Últimas ventas del producto al capturar. */
  product_history: boolean;
  /** Al modificar una orden que ya está en Mesa, ofrece avisar a un grupo de WhatsApp. */
  notify_group_on_change: boolean;
  /** Marca «IA» en las órdenes creadas con el asistente, con su filtro. */
  list_ai: boolean;
  /** Cada usuario elige colores por columna o por valor (lista y detalle). */
  row_colors: boolean;
  /** Productos de interés del cliente: primero y con filtro al capturar. */
  customer_products: boolean;
  /** Al crear la orden ofrece mandar la confirmación al cliente. */
  confirm_to_customer: boolean;
  /** Clientes que trabajan con remisión y facturan varias órdenes juntas. */
  remissions: boolean;
  /** Último grupo usado para el aviso (se propone, se puede cambiar). */
  notify_group: { id: string; name: string } | null;
}

export function defaultSalesOrderRules(): SalesOrderRules {
  return {
    list_branch: true,
    list_scope: true,
    list_notes: false,
    list_created_time: false,
    list_delivery_date: false,
    min_order_amount: null,
    credit_note_free_amount: null,
    allow_zero_quantity: false,
    confirm_zero_price: false,
    keep_drafts: false,
    full_edit: false,
    product_history: false,
    notify_group_on_change: false,
    list_ai: false,
    row_colors: false,
    customer_products: false,
    confirm_to_customer: false,
    remissions: false,
    notify_group: null,
  };
}

const MAX_MIN_AMOUNT = 10_000_000;

export function normalizeSalesOrderRules(raw: unknown): SalesOrderRules {
  const rules = defaultSalesOrderRules();
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  for (const key of Object.keys(rules) as (keyof SalesOrderRules)[]) {
    if (typeof rules[key] === 'boolean' && typeof source[key] === 'boolean') {
      (rules as unknown as Record<string, unknown>)[key] = source[key];
    }
  }
  const amount = Number(source.min_order_amount);
  if (source.min_order_amount != null && Number.isFinite(amount) && amount > 0) {
    rules.min_order_amount = Math.min(Math.round(amount * 100) / 100, MAX_MIN_AMOUNT);
  }
  // 0 es válido: todo reclamo pide autorización.
  const free = Number(source.credit_note_free_amount);
  if (source.credit_note_free_amount != null && source.credit_note_free_amount !== '' && Number.isFinite(free) && free >= 0) {
    rules.credit_note_free_amount = Math.min(Math.round(free * 100) / 100, MAX_MIN_AMOUNT);
  }
  const group = source.notify_group as { id?: unknown; name?: unknown } | null | undefined;
  const groupId = typeof group?.id === 'string' ? group.id.trim() : '';
  if (groupId) {
    rules.notify_group = { id: groupId.slice(0, 80), name: String(group?.name ?? '').trim().slice(0, 120) };
  }
  return rules;
}

/** Lee las reglas del JSON guardado (`fields`). */
export function readSalesOrderRules(fields: unknown): SalesOrderRules {
  const source = fields && typeof fields === 'object' ? (fields as Record<string, unknown>) : {};
  return normalizeSalesOrderRules(source.rules);
}
