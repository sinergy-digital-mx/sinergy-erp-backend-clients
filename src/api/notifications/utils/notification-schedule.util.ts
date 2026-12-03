import { DEFAULT_NOTIFICATION_TIMEZONE, RECOMMENDED_SEND_TIMES } from '../notifications.constants';

/**
 * Horarios de las reglas: todo se calcula en la hora local de la regla
 * (`timezone`, por defecto America/Tijuana), sin depender de la zona del servidor.
 */

export interface LocalParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidSendTime(value: unknown): value is string {
  return typeof value === 'string' && TIME_RE.test(value);
}

export function isValidTimeZone(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function resolveTimeZone(value?: string | null): string {
  return isValidTimeZone(value) ? (value as string) : DEFAULT_NOTIFICATION_TIMEZONE;
}

/** Horarios recomendados según las veces al día (1 → 10:00; 2 → 10:00 y 17:00). */
export function recommendedSendTimes(timesPerDay: number): string[] {
  return [...RECOMMENDED_SEND_TIMES[timesPerDay === 2 ? 2 : 1]];
}

/**
 * Normaliza los horarios: válidos, sin repetir, ordenados y exactamente
 * `timesPerDay` (si faltan se completan con los recomendados).
 */
export function normalizeSendTimes(timesPerDay: number, sendTimes?: unknown): string[] {
  const count = timesPerDay === 2 ? 2 : 1;
  const given = Array.isArray(sendTimes) ? sendTimes.filter(isValidSendTime) : [];
  const unique = [...new Set(given)].sort();
  if (unique.length >= count) return unique.slice(0, count);
  const filled = [...unique];
  for (const time of recommendedSendTimes(count)) {
    if (filled.length >= count) break;
    if (!filled.includes(time)) filled.push(time);
  }
  return filled.sort();
}

export function localParts(now: Date, timeZone: string): LocalParts {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: resolveTimeZone(timeZone),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  const hour = read('hour');
  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour: hour === 24 ? 0 : hour,
    minute: read('minute'),
  };
}

const pad = (value: number) => String(value).padStart(2, '0');

/** 'AAAA-MM-DD' local de la regla. */
export function localDateKey(now: Date, timeZone: string): string {
  const p = localParts(now, timeZone);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** Fecha local de la regla como Date a medianoche (para contar días de atraso). */
export function localToday(now: Date, timeZone: string): Date {
  const p = localParts(now, timeZone);
  return new Date(p.year, p.month - 1, p.day);
}

/** Clave del horario: '2026-12-02T10:00'. */
export function slotKey(dateKey: string, time: string): string {
  return `${dateKey}T${time}`;
}

/**
 * Último horario de hoy que ya pasó (hora local de la regla), o null si aún no
 * llega el primero. Si el servidor estuvo apagado en un horario, solo se toma el
 * más reciente (no se mandan dos de golpe).
 */
export function latestDueSlot(
  sendTimes: string[],
  now: Date,
  timeZone: string,
): string | null {
  const p = localParts(now, timeZone);
  const current = `${pad(p.hour)}:${pad(p.minute)}`;
  const due = sendTimes.filter((time) => isValidSendTime(time) && time <= current).sort();
  if (!due.length) return null;
  return slotKey(`${p.year}-${pad(p.month)}-${pad(p.day)}`, due[due.length - 1]);
}

/** ¿Toca procesar el horario? Solo si es posterior al último procesado. */
export function shouldRunSlot(slot: string | null, lastSlotKey?: string | null): slot is string {
  if (!slot) return false;
  return !lastSlotKey || slot > lastSlotKey;
}

/** Días entre dos fechas 'AAAA-MM-DD' (b − a). */
export function daysBetweenDateKeys(a: string, b: string): number {
  const toUtc = (key: string) => {
    const [y, m, d] = key.slice(0, 10).split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(b) - toUtc(a)) / 86400000);
}

/**
 * Repetición: con un envío previo de la misma regla al mismo cliente/contrato/canal,
 * se vuelve a mandar el mismo día (otro horario) o cuando pasan N días.
 */
export function isRepeatAllowed(
  lastSentDateKey: string | null | undefined,
  todayKey: string,
  repeatEveryDays: number,
): boolean {
  if (!lastSentDateKey) return true;
  const gap = daysBetweenDateKeys(lastSentDateKey, todayKey);
  if (gap <= 0) return true;
  return gap >= Math.max(1, Math.floor(repeatEveryDays || 1));
}

/** Resumen legible: "2 veces al día · 10:00 y 17:00". */
export function scheduleSummary(sendTimes: string[]): string {
  const times = [...sendTimes].sort();
  if (!times.length) return 'Sin horario';
  const label = times.length === 1 ? '1 vez al día' : `${times.length} veces al día`;
  return `${label} · ${times.join(' y ')}`;
}

/** Clave para envíos manuales de una regla (por minuto: evita doble clic). */
export function manualSlotKey(now: Date, timeZone: string): string {
  const p = localParts(now, timeZone);
  return `manual:${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}
