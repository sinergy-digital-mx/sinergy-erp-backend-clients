export const PLANNER_TIME_ZONE = 'America/Tijuana';

export const PLANNER_ELIGIBLE_STATUSES = [
  'Creada',
  'Reservada',
  'En Selección',
  'Lista para entrega',
  'Lista para envío',
  'En cola',
  'En Camino',
  'En camión',
] as const;

export interface PlannerCard {
  sales_order_id: string;
  folio: string;
  customer_id: number;
  customer_name: string;
  city: string | null;
  general_status: string;
  tentative_date: string | null;
  route_code: string | null;
  route_name: string | null;
  sort_order: number | null;
  planned_date: string | null;
  /** Fila en planner_placements. Si no hay, la fecha tentativa acomoda el día. */
  has_placement: boolean;
  /** Envío planeado del día donde va la orden. */
  planner_shipment_id: string | null;
  /** Factura timbrada vigente de la orden (la más reciente). Null si no está facturada. */
  invoice?: PlannerInvoiceSummary | null;
  /** Hora de entrega «HH:mm» capturada en la venta. */
  delivery_time?: string | null;
  /** Orden en Creada: sin inventario suficiente; no puede ir en un envío. */
  stock_short?: boolean;
}

export interface PlannerInvoiceSummary {
  series: string | null;
  folio: string | null;
  uuid: string | null;
  total: number;
  currency: string;
  stamped_at: string | null;
  receptor: string | null;
  /** Cuántas facturas timbradas tiene la orden. */
  count: number;
}

/** Envío planeado: agrupa órdenes de un día; al subir la primera orden se crea el envío logístico. */
export interface PlannerShipmentCard {
  id: string;
  planned_date: string;
  name: string | null;
  sort_order: number;
  billing_branch_id: string | null;
  truck_id: string | null;
  truck_name: string | null;
  /** Nomenclatura corta de la unidad: código, o el nombre sin placas. */
  truck_label?: string | null;
  driver_id: string | null;
  driver_name: string | null;
  /** Nombre y primer apellido del chofer. */
  driver_short?: string | null;
  shipping_id: string | null;
  shipping_status: string | null;
  shipping_folio?: string | null;
}

export interface PlannerWeekBucket {
  week_start: string;
  week_end: string;
  outside_count: number;
  unscheduled: PlannerCard[];
  days: { date: string; items: PlannerCard[]; shipments?: PlannerShipmentCard[] }[];
  /** Interruptor `planner_shipments` de la organización. */
  shipments_enabled?: boolean;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isRealIsoDate(value: string): boolean {
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function addIsoDays(iso: string, days: number): string {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Lunes de la semana que contiene esa fecha de calendario. */
export function mondayOf(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay();
  const diff = weekday === 0 ? -6 : 1 - weekday;
  return addIsoDays(iso, diff);
}

export function todayInTimeZone(now: Date, timeZone = PLANNER_TIME_ZONE): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function weekDaysFrom(anchorIso: string): string[] {
  const start = mondayOf(anchorIso);
  return Array.from({ length: 7 }, (_, index) => addIsoDays(start, index));
}

function compareInbox(left: PlannerCard, right: PlannerCard): number {
  const leftDate = left.tentative_date ?? '9999-99-99';
  const rightDate = right.tentative_date ?? '9999-99-99';
  if (leftDate !== rightDate) return leftDate < rightDate ? -1 : 1;
  return left.folio.localeCompare(right.folio, 'es');
}

function compareDay(left: PlannerCard, right: PlannerCard): number {
  const leftOrder = left.sort_order ?? Number.MAX_SAFE_INTEGER;
  const rightOrder = right.sort_order ?? Number.MAX_SAFE_INTEGER;
  if (leftOrder !== rightOrder) return leftOrder - rightOrder;
  return left.folio.localeCompare(right.folio, 'es');
}

/** Parte las órdenes elegibles en bandeja, días de la semana y conteo fuera de rango. */
export function bucketPlannerWeek(rows: PlannerCard[], days: string[]): PlannerWeekBucket {
  const start = days[0];
  const end = days[days.length - 1];
  const daySet = new Set(days);
  const byDay = new Map<string, PlannerCard[]>(days.map((date) => [date, []]));
  const unscheduled: PlannerCard[] = [];
  let outsideCount = 0;

  for (const row of rows) {
    if (row.planned_date && daySet.has(row.planned_date)) {
      byDay.get(row.planned_date)?.push(row);
      continue;
    }
    if (row.planned_date) continue;
    if (row.has_placement || !row.tentative_date) {
      unscheduled.push(row);
      continue;
    }
    if (row.tentative_date >= start && row.tentative_date <= end) {
      byDay.get(row.tentative_date)?.push(row);
      continue;
    }
    outsideCount += 1;
  }

  unscheduled.sort(compareInbox);
  for (const items of byDay.values()) items.sort(compareDay);

  return {
    week_start: start,
    week_end: end,
    outside_count: outsideCount,
    unscheduled,
    days: days.map((date) => ({ date, items: byDay.get(date) ?? [] })),
  };
}
