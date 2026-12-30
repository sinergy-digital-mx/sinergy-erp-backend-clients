/** Las fechas y horas de vigencia se capturan y se leen en esta zona. */
const TIMEZONE = 'America/Tijuana';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** HH:mm de 24 horas. */
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Fecha y hora de un momento en Tijuana: `AAAA-MM-DDTHH:mm`. */
export function localStamp(at: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(at);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

/** Momento exacto en que entra en vigor. Sin hora, al empezar el día. Toma en cuenta el cambio de horario. */
export function effectiveInstant(date: string, time: string | null): Date {
  const wanted = Date.parse(`${date}T${time || '00:00'}:00Z`);
  let instant = wanted;
  // Dos vueltas: la segunda corrige si el primer cálculo cayó del otro lado del cambio de horario.
  for (let i = 0; i < 2; i++) instant += wanted - Date.parse(`${localStamp(new Date(instant))}:00Z`);
  return new Date(instant);
}

/** Para guardar en `datetime` (UTC). */
export function sqlUtc(at: Date): string {
  return at.toISOString().slice(0, 19).replace('T', ' ');
}

/** "Dec 30 26, 6:00 am". Sin hora, solo la fecha. */
export function effectiveText(date: string, time: string | null): string {
  const [y, m, d] = date.split('-').map(Number);
  const day = `${MONTHS[m - 1]} ${d} ${String(y).slice(-2)}`;
  if (!time) return day;
  const [hour, minute] = time.split(':');
  return `${day}, ${Number(hour) % 12 || 12}:${minute} ${Number(hour) < 12 ? 'am' : 'pm'}`;
}
