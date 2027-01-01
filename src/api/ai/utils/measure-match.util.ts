/**
 * Medidas en los nombres de madera y herrajes ("RIEL 18\" 45MM", "TRIPLAY 3/4 4X8"). `matchScore` no ve
 * los números sueltos, así que productos que solo cambian de medida le parecen iguales.
 */
import { matchScore, normalizeText } from './order-match.util';

interface MeasuredProduct {
  name: string;
  sku?: string | null;
  external_sku?: string | null;
}

/** Sin la medida confirmada no llega al puntaje con que se elige solo (`obviousMatch` pide 0.75). */
export const UNCONFIRMED_MEASURE_MAX = 0.74;

/** Números del texto: "3/4" y "0.75" son lo mismo; los de una clave ("C2") no cuentan. */
export function measures(text: string): string[] {
  const clean = String(text ?? '')
    .toLowerCase()
    .replace(/(\d["']?)\s*x\s*(?=[\d.])/g, '$1 ');
  const found = clean.match(/(?<![a-z\d./])(?:\d+\/\d+|\d*\.\d+|\d+)/g) ?? [];
  return Array.from(new Set(found.map(measureKey)));
}

function measureKey(value: string): string {
  const [top, bottom] = value.split('/').map(Number);
  // 4/4, 5/4 y 8/4 son gruesos de madera: se quedan como vienen.
  if (bottom && top < bottom) return String(Math.round((top / bottom) * 1000) / 1000);
  return bottom !== undefined ? value : String(Number(value));
}

/** ¿El producto tiene las mismas medidas que el renglón? `none`: ninguno de los dos trae. */
export function compareMeasures(ref: string, name: string): { status: 'same' | 'different' | 'none'; shared: number } {
  const wanted = measures(ref);
  const offered = measures(name);
  if (!wanted.length && !offered.length) return { status: 'none', shared: 1 };
  const hits = wanted.filter((item) => offered.includes(item)).length;
  const shared = hits / Math.max(wanted.length, offered.length);
  return { status: wanted.length > 0 && hits === wanted.length ? 'same' : 'different', shared };
}

/** Parecido de 0 a 1 tomando en cuenta las medidas; solo el nombre idéntico o el código igual llegan a 1. */
export function measuredScore(ref: string, product: MeasuredProduct): number {
  const wanted = normalizeText(ref);
  if (wanted && wanted === normalizeText(product.name)) return 1;
  const score = matchScore(ref, product);
  if (!score) return 0;
  if ([product.sku, product.external_sku].some((sku) => sku && normalizeText(sku) === wanted)) return 1;
  const { status, shared } = compareMeasures(ref, product.name);
  if (status === 'none') return Math.min(score, 0.98);
  // Las medidas pesan una parte del puntaje para que la que coincide quede arriba.
  const weighted = Math.round(score * (0.7 + 0.3 * shared) * 100) / 100;
  return Math.min(weighted, status === 'same' ? 0.98 : UNCONFIRMED_MEASURE_MAX);
}
