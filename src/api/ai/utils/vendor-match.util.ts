import { matchScore, normalizeText, obviousMatch } from './order-match.util';

/** Terminaciones de sociedad: no distinguen a un proveedor de otro. */
const LEGAL_WORDS = new Set([
  's', 'a', 'c', 'v', 'r', 'l', 'p', 'i', 'b', 'de', 'sa', 'cv', 'rl', 'sapi', 'srl', 'spr', 'sc', 'ac',
  'co', 'ltd', 'limited', 'inc', 'llc', 'corp', 'corporation', 'company', 'pte', 'gmbh', 'int', 'international',
]);

export interface VendorNames {
  name?: string | null;
  company_name?: string | null;
  legal_name?: string | null;
  razon_social?: string | null;
  rfc?: string | null;
  tax_id?: string | null;
}

/** Nombre sin la terminación de sociedad: «CHAPA INDUSTRIAS S.A. DE C.V.» → «chapa industrias». */
export function vendorCoreName(value: string | null | undefined): string {
  const words = normalizeText(value).split(' ').filter(Boolean);
  while (words.length > 1 && LEGAL_WORDS.has(words[words.length - 1])) words.pop();
  return words.join(' ');
}

function compactRfc(value: string | null | undefined): string {
  return String(value ?? '').toUpperCase().replace(/[^A-Z0-9&Ñ]/g, '');
}

export function vendorScore(hint: string, vendor: VendorNames): number {
  const target = vendorCoreName(hint);
  if (!target) return 0;
  const names = [vendor.name, vendor.company_name, vendor.legal_name, vendor.razon_social].map(vendorCoreName).filter(Boolean);
  let best = 0;
  for (const name of names) {
    if (name.replace(/ /g, '') === target.replace(/ /g, '')) return 1;
    // En el catálogo suele ir el nombre corto («Sayer Lack») y en la factura el completo, o al revés.
    best = Math.max(best, Math.min(0.95, matchScore(target, { name })), Math.min(0.95, matchScore(name, { name: target })));
  }
  return best;
}

export type VendorMatch<T> = { status: 'found' | 'ambiguous' | 'not_found'; selected: T | null; options: T[] };

/** El RFC manda; si no viene o no está registrado, decide el nombre. */
export function matchVendor<T extends VendorNames>(hint: string, rfc: string | null, vendors: T[], max = 5): VendorMatch<T> {
  const wanted = compactRfc(rfc);
  const byRfc = wanted.length >= 9 ? vendors.filter((row) => [row.rfc, row.tax_id].some((id) => compactRfc(id) === wanted)) : [];
  if (byRfc.length === 1) return { status: 'found', selected: byRfc[0], options: [] };
  const scored = (byRfc.length ? byRfc : vendors)
    .map((vendor) => ({ vendor, score: vendorScore(hint, vendor) }))
    .filter((item) => byRfc.length > 0 || item.score >= 0.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, max);
  if (!scored.length) return { status: 'not_found', selected: null, options: [] };
  if (obviousMatch(scored.map((item) => item.score)) === 'found') {
    return { status: 'found', selected: scored[0].vendor, options: [] };
  }
  return { status: 'ambiguous', selected: null, options: scored.map((item) => item.vendor) };
}
