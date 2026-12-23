/** Trabajo pendiente de las órdenes de venta (tarjetas de operación del listado). */
export const SALES_ORDER_FOCUS = ['today', 'late', 'missing', 'to_supply', 'in_desk', 'ready'] as const;
export type SalesOrderFocus = (typeof SALES_ORDER_FOCUS)[number];

/** Estados en los que la orden ya no se entrega: terminada, o sin nada por hacer. */
const FINISHED = ['Surtida', 'Entregada', 'Entregada parcial', 'No entregada', 'Cancelada'];

const STATUS_BY_FOCUS: Partial<Record<SalesOrderFocus, string[]>> = {
  // Creada = espera inventario; Reservada = completa, falta mandarla a Mesa.
  missing: ['Creada'],
  to_supply: ['Reservada'],
  in_desk: ['En Selección'],
  ready: ['Lista para entrega', 'Lista para envío', 'En cola', 'En Camino', 'En camión'],
};

export interface SalesOrderFocusFilter {
  sql: string;
  params: Record<string, unknown>;
}

/** Condición SQL de una tarjeta. `today` = fecha de la operación (YYYY-MM-DD). */
export function salesOrderFocusFilter(focus: SalesOrderFocus, today: string, alias = 'so'): SalesOrderFocusFilter {
  const statuses = STATUS_BY_FOCUS[focus];
  if (statuses) {
    return { sql: `${alias}.general_status IN (:...focusStatuses)`, params: { focusStatuses: statuses } };
  }
  const operator = focus === 'late' ? '<' : '=';
  return {
    sql: `${alias}.general_status NOT IN (:...focusFinished) AND ${alias}.expected_delivery_date ${operator} :focusToday`,
    params: { focusFinished: FINISHED, focusToday: today },
  };
}

export interface SalesOrderOperationRow {
  general_status: string | null;
  is_today: number | string | null;
  is_late: number | string | null;
  cnt: number | string | null;
}

export type SalesOrderOperationStats = Record<SalesOrderFocus, number>;

export function buildOperationStats(rows: SalesOrderOperationRow[]): SalesOrderOperationStats {
  const stats: SalesOrderOperationStats = { today: 0, late: 0, missing: 0, to_supply: 0, in_desk: 0, ready: 0 };
  for (const row of rows) {
    const status = row.general_status ?? '';
    const count = Number(row.cnt) || 0;
    for (const [focus, statuses] of Object.entries(STATUS_BY_FOCUS)) {
      if (statuses.includes(status)) stats[focus as SalesOrderFocus] += count;
    }
    if (FINISHED.includes(status)) continue;
    if (Number(row.is_today)) stats.today += count;
    if (Number(row.is_late)) stats.late += count;
  }
  return stats;
}

/** Hoy en la zona de la operación (YYYY-MM-DD). */
export function operationToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Tijuana' }).format(now);
}
