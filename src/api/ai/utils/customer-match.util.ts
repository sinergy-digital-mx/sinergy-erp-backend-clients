/**
 * Encontrar al cliente aunque su nombre venga mal escrito, pegado o a medias
 * («INMERKMEK» → «CABANAINMERMEX»). Sin IA: compara letras.
 */

/** Desde este parecido vale la pena proponerlo. */
const MIN_SIMILARITY = 0.7;
/** Distancia máxima con el más parecido para seguir en la lista. */
const MAX_GAP = 0.15;

export interface CustomerNameFields {
  name?: string | null;
  lastname?: string | null;
  company_name?: string | null;
  fiscal_razon_social?: string | null;
}

function compact(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/** Parecido (0 a 1) de `query` con el tramo de `text` que más se le parece. */
export function closestPartSimilarity(query: string, text: string): number {
  if (!query || !text) return 0;
  if (text.includes(query)) return 1;
  let previous = new Array<number>(text.length + 1).fill(0);
  for (let i = 1; i <= query.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= text.length; j += 1) {
      current[j] = Math.min(
        previous[j - 1] + (query[i - 1] === text[j - 1] ? 0 : 1),
        previous[j] + 1,
        current[j - 1] + 1,
      );
    }
    previous = current;
  }
  return 1 - Math.min(...previous) / query.length;
}

/** Parecido de lo escrito con un nombre: completo y pegado, o palabra por palabra en cualquier orden. */
export function nameSimilarity(query: string, name: string): number {
  const target = compact(name);
  const whole = compact(query);
  if (whole.length < 4 || !target) return 0;
  const words = query.split(/\s+/).map(compact).filter((word) => word.length >= 3);
  const byWord = words.length > 1
    ? words.reduce((sum, word) => sum + closestPartSimilarity(word, target), 0) / words.length
    : 0;
  return Math.max(closestPartSimilarity(whole, target), byWord);
}

/** Clientes que más se parecen a lo escrito, del más al menos parecido. */
export function similarCustomers<T extends CustomerNameFields>(query: string, rows: T[], limit = 5): T[] {
  const scored = rows
    .map((row) => ({
      row,
      score: Math.max(
        nameSimilarity(query, `${row.name ?? ''} ${row.lastname ?? ''}`),
        nameSimilarity(query, row.company_name ?? ''),
        nameSimilarity(query, row.fiscal_razon_social ?? ''),
      ),
    }))
    .filter((item) => item.score >= MIN_SIMILARITY)
    .sort((a, b) => b.score - a.score);
  // Si hay uno muy parecido, los lejanos solo estorban.
  return scored
    .filter((item) => item.score >= scored[0].score - MAX_GAP)
    .slice(0, limit)
    .map((item) => item.row);
}
