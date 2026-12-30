import { normalizeText } from '../../ai/utils/order-match.util';

/** Palabra del catálogo (normalizada) → en cuántos productos aparece. */
export type ProductVocabulary = Map<string, number>;

type RunQuery = (sql: string, params: unknown[]) => Promise<Array<{ name: string }>>;

export function buildProductVocabulary(names: string[]): ProductVocabulary {
  const vocabulary: ProductVocabulary = new Map();
  for (const name of names) {
    for (const word of new Set(normalizeText(name).split(' '))) {
      if (word) vocabulary.set(word, (vocabulary.get(word) ?? 0) + 1);
    }
  }
  return vocabulary;
}

export async function loadProductVocabulary(query: RunQuery, tenantId: string): Promise<ProductVocabulary> {
  const rows = await query('SELECT name FROM products WHERE tenant_id = ? AND is_active = 1', [tenantId]);
  return buildProductVocabulary(rows.map((row) => row.name));
}

/** Letras de diferencia entre dos palabras; deja de contar al pasar de `max`. */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
        previous[j] + 1,
        current[j - 1] + 1,
      );
    }
    if (Math.min(...current) > max) return max + 1;
    previous = current;
  }
  return previous[b.length];
}

/**
 * Cambia las palabras que el catálogo no tiene por la más parecida que sí tiene
 * («papa ruset» → «papa russet»). Regresa null si no hay nada que corregir.
 */
export function correctProductSearch(search: string, vocabulary: ProductVocabulary): string | null {
  const words = normalizeText(search).split(' ').filter(Boolean);
  const known = Array.from(vocabulary.keys());
  let changed = false;
  const corrected = words.map((word) => {
    // Los códigos y las palabras cortas no se adivinan.
    if (word.length < 4 || /\d/.test(word) || known.some((item) => item.includes(word))) return word;
    const max = word.length >= 6 ? 2 : 1;
    let best: { word: string; distance: number; count: number } | null = null;
    for (const [item, count] of vocabulary) {
      if (item.length < 4 || /\d/.test(item)) continue;
      const distance = editDistance(word, item, max);
      if (distance > max) continue;
      if (!best || distance < best.distance || (distance === best.distance && count > best.count)) {
        best = { word: item, distance, count };
      }
    }
    if (!best) return word;
    changed = true;
    return best.word;
  });
  return changed ? corrected.join(' ') : null;
}

/** Búsqueda corregida contra el catálogo de la organización; se usa solo cuando lo escrito no dio nada. */
export async function findCorrectedProductSearch(
  query: RunQuery,
  tenantId: string,
  search: string | null | undefined,
): Promise<string | null> {
  const text = String(search ?? '').trim();
  // `código!` pide coincidencia exacta.
  if (text.length < 4 || text.endsWith('!')) return null;
  return correctProductSearch(text, await loadProductVocabulary(query, tenantId));
}
