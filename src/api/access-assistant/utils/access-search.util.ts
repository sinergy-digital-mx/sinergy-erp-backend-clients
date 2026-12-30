import { BadRequestException } from '@nestjs/common';
import { normalizeText } from '../../ai/utils/agent-input.util';

const COMMON = new Set([
  'de',
  'del',
  'la',
  'las',
  'el',
  'los',
  'en',
  'y',
  'a',
  'al',
  'un',
  'una',
  'lo',
  'que',
  'para',
  'con',
  'ver',
  'poder',
  'permiso',
  'permisos',
  'seccion',
]);

/** «márgenes» y «margen» se buscan igual. */
const stem = (word: string): string =>
  word.length > 5 && word.endsWith('es')
    ? word.slice(0, -2)
    : word.length > 4 && word.endsWith('s')
      ? word.slice(0, -1)
      : word;

/** Los que coinciden con más palabras; si alguno trae todas, solo esos. Sin búsqueda, todos. */
export function searchBest<T>(
  items: T[],
  text: (item: T) => string,
  search: string,
): T[] {
  const words = normalizeText(search)
    .split(/[^a-z0-9ñ_@.]+/)
    .filter((word) => word && !COMMON.has(word))
    .map(stem);
  if (!words.length) return items;
  const scored = items
    .map((item) => {
      const target = normalizeText(text(item));
      return {
        item,
        score: words.filter((word) => target.includes(word)).length,
      };
    })
    .filter(({ score }) => score > 0);
  const best = Math.max(0, ...scored.map(({ score }) => score));
  return scored.filter(({ score }) => score === best).map(({ item }) => item);
}

/** Encuentra uno solo por nombre. Si hay varios parecidos no adivina: regresa la lista para preguntar. */
export function pickOne<T>(
  items: T[],
  names: (item: T) => string[],
  show: (item: T) => string,
  search: string,
  what: string,
): T {
  const wanted = normalizeText(search);
  if (!wanted) throw new BadRequestException(`Falta ${what}.`);
  const exact = items.filter((item) =>
    names(item).some((name) => normalizeText(name) === wanted),
  );
  const words = wanted.split(' ');
  const found = exact.length
    ? exact
    : items.filter((item) =>
        words.every((word) =>
          normalizeText(names(item).join(' ')).includes(word),
        ),
      );
  if (found.length === 1) return found[0];
  if (!found.length)
    throw new BadRequestException(
      `No encontré ${what} «${search}» en tu empresa.`,
    );
  throw new BadRequestException(
    `Hay varios que coinciden con «${search}»: ${found.slice(0, 8).map(show).join('; ')}. Pregunta cuál es.`,
  );
}
