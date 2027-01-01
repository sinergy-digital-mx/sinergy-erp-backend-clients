/** Gráfica que el Asistente IA muestra en el chat. Los números salen de la base, nunca de la IA. */
export interface AssistantChart {
  type: 'chart';
  /** columns = tiempo; bars = comparación entre nombres. */
  kind: 'columns' | 'bars';
  title: string;
  subtitle: string;
  format: 'number' | 'money';
  currency: string | null;
  points: AssistantChartPoint[];
  note: string | null;
}

export interface AssistantChartPoint {
  label: string;
  value: number;
  /** Texto largo para el detalle del punto. */
  detail?: string;
}

export type TimeBucket = 'day' | 'week' | 'month';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_MS = 86_400_000;
const MAX_BUCKETS: Record<TimeBucket, number> = { day: 62, week: 53, month: 36 };

const toUtc = (date: string) => new Date(`${date}T00:00:00Z`);
const toIso = (date: Date) => date.toISOString().slice(0, 10);

/** «Aug 3» o «Aug 3 26». */
export function shortDate(date: string, withYear = false): string {
  const [year, month, day] = date.split('-').map(Number);
  return `${MONTHS[month - 1]} ${day}${withYear ? ` ${String(year).slice(-2)}` : ''}`;
}

export function rangeLabel(from: string, to: string): string {
  return from === to ? shortDate(from, true) : `${shortDate(from, true)} – ${shortDate(to, true)}`;
}

/** Primer día del periodo al que pertenece la fecha (la semana empieza en lunes). */
export function bucketStart(date: string, bucket: TimeBucket): string {
  if (bucket === 'day') return date;
  if (bucket === 'month') return `${date.slice(0, 7)}-01`;
  const value = toUtc(date);
  return toIso(new Date(value.getTime() - ((value.getUTCDay() + 6) % 7) * DAY_MS));
}

function nextBucket(start: string, bucket: TimeBucket): string {
  const value = toUtc(start);
  if (bucket === 'month') value.setUTCMonth(value.getUTCMonth() + 1);
  else value.setUTCDate(value.getUTCDate() + (bucket === 'week' ? 7 : 1));
  return toIso(value);
}

/** Si el rango tiene demasiados puntos para leerse, sube a semana o a mes. */
export function fitBucket(from: string, to: string, bucket: TimeBucket): TimeBucket {
  const days = (toUtc(to).getTime() - toUtc(from).getTime()) / DAY_MS + 1;
  if (bucket === 'day' && days > MAX_BUCKETS.day) return fitBucket(from, to, 'week');
  if (bucket === 'week' && days / 7 > MAX_BUCKETS.week) return 'month';
  return bucket;
}

/** Junta los días en su periodo; los periodos sin movimiento salen en cero. */
export function timePoints(
  rows: Array<{ day: string; value: number }>,
  from: string,
  to: string,
  bucket: TimeBucket,
): AssistantChartPoint[] {
  const sums = new Map<string, number>();
  for (const row of rows) {
    const key = bucketStart(row.day, bucket);
    sums.set(key, (sums.get(key) ?? 0) + Number(row.value || 0));
  }
  const points: AssistantChartPoint[] = [];
  const last = bucketStart(to, bucket);
  for (let key = bucketStart(from, bucket); key <= last && points.length < 400; key = nextBucket(key, bucket)) {
    const [year, month] = key.split('-');
    points.push({
      label: bucket === 'month' ? `${MONTHS[Number(month) - 1]} ${year}` : shortDate(key),
      detail: bucket === 'month' ? undefined : bucket === 'week' ? `Semana del ${shortDate(key, true)}` : shortDate(key, true),
      value: round2(sums.get(key) ?? 0),
    });
  }
  return points;
}

/** Los mayores primero; `hidden` dice cuántos quedaron fuera. */
export function topPoints(rows: Array<{ label: string; value: number }>, limit = 10): { points: AssistantChartPoint[]; hidden: number } {
  const sorted = rows
    .map((row) => ({ label: String(row.label ?? '').trim() || 'Sin dato', value: round2(Number(row.value || 0)) }))
    .sort((a, b) => b.value - a.value);
  return { points: sorted.slice(0, limit), hidden: Math.max(0, sorted.length - limit) };
}

/** Agrega la razón social solo a los nombres repetidos («CEDIS Tijuana» existe en dos empresas). */
export function disambiguate<T extends { name: string; company: string | null }>(rows: T[]): Array<T & { label: string }> {
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(row.name, (counts.get(row.name) ?? 0) + 1);
  return rows.map((row) => ({
    ...row,
    label: (counts.get(row.name) ?? 0) > 1 && row.company ? `${row.name} · ${row.company}` : row.name,
  }));
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
