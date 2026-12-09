/**
 * Folio de viaje legible: MES + día + año corto, día de la semana y consecutivo del día.
 * Ej. 9 nov 2026 (lunes), primer viaje → NOV926-LUN-1.
 */

const MONTHS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const WEEKDAYS = ['DOM', 'LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB'];

type QueryFn = (sql: string, params: unknown[]) => Promise<Array<Record<string, unknown>>>;

/** Día AAAA-MM-DD a partir de Date o string (sin correr la zona horaria). */
export function shippingDayKey(value: Date | string): string {
  if (typeof value === 'string') return value.slice(0, 10);
  const y = value.getFullYear();
  const m = String(value.getMonth() + 1).padStart(2, '0');
  const d = String(value.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** "NOV926-LUN" para el día dado. */
export function shippingFolioPrefix(value: Date | string): string {
  const [y, m, d] = shippingDayKey(value).split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${MONTHS[m - 1]}${d}${String(y).slice(-2)}-${WEEKDAYS[weekday]}`;
}

export function shippingFolio(value: Date | string, sequence: number): string {
  return `${shippingFolioPrefix(value)}-${sequence}`;
}

/** Siguiente folio libre del día para la organización. */
export async function nextShippingFolio(query: QueryFn, tenantId: string, value: Date | string): Promise<string> {
  const prefix = shippingFolioPrefix(value);
  const rows = await query(
    `SELECT folio FROM shippings WHERE tenant_id = ? AND folio LIKE ?`,
    [tenantId, `${prefix}-%`],
  );
  let max = 0;
  for (const row of rows) {
    const n = Number(String(row.folio ?? '').slice(prefix.length + 1));
    if (Number.isFinite(n) && n > max) max = n;
  }
  return shippingFolio(value, max + 1);
}
