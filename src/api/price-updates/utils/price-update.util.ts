import { roundUnitAmount } from '../../../common/utils/unit-amount.util';

export function meanCost(costs: Array<number | null | undefined>): number | null {
  const values = costs.filter(
    (value): value is number => typeof value === 'number' && Number.isFinite(value),
  );
  if (!values.length) return null;
  return roundUnitAmount(values.reduce((sum, value) => sum + value, 0) / values.length);
}

/**
 * Costo base cuando nadie lo ha capturado: el de la versión vigente y, si no hay, la última compra.
 * No se promedian compras: en verdura el costo cambia demasiado entre una y otra.
 */
export function automaticBaseCost(
  previousBase: number | null,
  lastCost: number | null,
  priorCost: number | null,
): number | null {
  return previousBase ?? lastCost ?? priorCost;
}

export function priceFromMargin(
  averageCost: number,
  marginPercent: number,
  uomFactor: number,
  baseFactor: number,
): number {
  const base = baseFactor > 0 ? baseFactor : 1;
  const factor = (uomFactor > 0 ? uomFactor : 1) / base;
  return roundUnitAmount(averageCost * factor * (1 + marginPercent / 100));
}

export function priceListLabel(listNumber: number | null, name: string): string {
  if (listNumber != null && Number.isFinite(listNumber)) {
    return `L${listNumber}`;
  }
  const trimmed = name.trim();
  if (trimmed.length <= 8) return trimmed;
  // Sin número: se quitan palabras genéricas ("Precio Mayoreo" → "Mayoreo").
  const words = trimmed
    .split(/\s+/)
    .filter((word) => !LABEL_STOPWORDS.has(word.toLowerCase()));
  if (words.length === 1 && words[0].length <= 10) return words[0];
  if (words.length > 1) {
    return words
      .slice(0, 4)
      .map((word) => word[0].toUpperCase())
      .join('');
  }
  return `${trimmed.slice(0, 7)}…`;
}

const LABEL_STOPWORDS = new Set(['precio', 'precios', 'lista', 'listas', 'de', 'del', 'la', 'el', 'los', 'las']);

export function isManualPrice(price: number | null, calculated: number | null): boolean {
  if (price == null || calculated == null) return false;
  return Math.abs(price - calculated) > 0.0001;
}
