import { Vendor } from '../../../entities/vendor/vendor.entity';
import { VendorType } from '../../../entities/vendor/vendor-type.enum';

export type VendorMatchReason = 'rfc' | 'tax_id' | 'name' | 'company' | 'bank';

export interface VendorSimilarMatch {
  id: string;
  name: string;
  company_name: string | null;
  rfc: string | null;
  tax_id: string | null;
  match_reasons: VendorMatchReason[];
  score: number;
}

const GENERIC_RFCS = new Set(['XAXX010101000', 'XEXX010101000']);
const LEGAL_SUFFIX =
  /\b(s\.?\s*a\.?|s\.?\s*de\s*r\.?\s*l\.?|s\.?\s*en\s*c\.?|c\.?\s*v\.?|s\.?\s*c\.?|llc|inc|ltd|gmbh|corp|co|company|sa|cv|srl|sas|de)\b/gi;
const SIMILAR_MATCH_LIMIT = 3;

function isFilled(value: unknown): boolean {
  if (value === null || value === undefined) {
    return false;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed || trimmed === '0' || trimmed === '0.00') {
      return false;
    }
    return true;
  }
  return Boolean(value);
}

export function computeVendorCompleteness(vendor: Partial<Vendor>): number {
  const isInternational = vendor.vendor_type === VendorType.INTERNATIONAL;
  const slots = [
    isFilled(vendor.company_name) || isFilled(vendor.name),
    isInternational ? isFilled(vendor.tax_id) : isFilled(vendor.rfc),
    isInternational ? isFilled(vendor.legal_name) : isFilled(vendor.razon_social),
    isFilled(vendor.street),
    isFilled(vendor.city),
    isFilled(vendor.state),
    isFilled(vendor.zip_code),
    isFilled(vendor.bank_name),
    isFilled(vendor.bank_account_holder),
    isInternational
      ? isFilled(vendor.bank_swift_bic) ||
        isFilled(vendor.bank_iban) ||
        isFilled(vendor.bank_account_number)
      : isFilled(vendor.bank_clabe) || isFilled(vendor.bank_account_number),
    isFilled(vendor.credit_days) || isFilled(vendor.credit_limit),
  ];
  if (isInternational) {
    slots.push(isFilled(vendor.country));
  }
  const filled = slots.filter(Boolean).length;
  return Math.round((filled / slots.length) * 100);
}

export function normalizeVendorName(value?: string | null): string | null {
  if (!value?.trim()) {
    return null;
  }
  const normalized = value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[.,'"()/]/g, ' ')
    .replace(LEGAL_SUFFIX, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return normalized || null;
}

export function normalizeFiscalId(value?: string | null): string | null {
  const id = value?.trim().toUpperCase().replace(/[\s.-]/g, '');
  if (!id || GENERIC_RFCS.has(id)) {
    return null;
  }
  return id;
}

export function normalizeBankId(value?: string | null): string | null {
  const id = value?.trim().toUpperCase().replace(/[\s-]/g, '');
  return id || null;
}

/** Distancia de edición; deja de calcular en cuanto rebasa `max` y devuelve `max + 1`. */
function boundedDistance(a: string, b: string, max: number): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const row = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) {
    row[j] = j;
  }
  for (let i = 1; i <= a.length; i += 1) {
    let prev = i - 1;
    row[0] = i;
    let best = i;
    for (let j = 1; j <= b.length; j += 1) {
      const current = row[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + cost);
      if (row[j] < best) best = row[j];
      prev = current;
    }
    if (best > max) return max + 1;
  }
  return Math.min(row[b.length], max + 1);
}

/** Recibe nombres ya normalizados. */
function namesLookSimilar(a: string | null, b: string | null): boolean {
  if (!a || !b) {
    return false;
  }
  if (a === b) {
    return true;
  }
  const [shorter, longer] = a.length <= b.length ? [a, b] : [b, a];
  if (shorter.length >= 8 && longer.includes(shorter)) {
    return true;
  }
  if (shorter.length < 6) {
    return false;
  }
  const distance = boundedDistance(a, b, 3);
  return distance <= 3 && (longer.length - distance) / longer.length >= 0.86;
}

/** Recibe identificadores ya normalizados. */
function fiscalIdsLookSimilar(a: string | null, b: string | null): boolean {
  if (!a || !b) {
    return false;
  }
  if (a === b) {
    return true;
  }
  if (Math.abs(a.length - b.length) > 1 || a.length < 10 || b.length < 10) {
    return false;
  }
  return a.slice(0, 10) === b.slice(0, 10) || boundedDistance(a, b, 2) <= 2;
}

export function vendorCompanyName(
  vendor?: { company_name?: string | null; name?: string | null } | null,
): string {
  return (vendor?.company_name || vendor?.name || '').trim();
}

function companyOf(vendor: Partial<Vendor>): string | null {
  return (
    vendor.company_name?.trim() ||
    vendor.name?.trim() ||
    vendor.razon_social?.trim() ||
    vendor.legal_name?.trim() ||
    null
  );
}

function bankIdsOf(vendor: Partial<Vendor>): string[] {
  return [
    normalizeBankId(vendor.bank_clabe),
    normalizeBankId(vendor.bank_iban),
    normalizeBankId(vendor.bank_account_number),
  ].filter((value): value is string => Boolean(value) && value!.length >= 6);
}

interface VendorMatchKeys {
  rfc: string | null;
  tax_id: string | null;
  company: string | null;
  banks: string[];
}

export interface IndexedVendor extends VendorMatchKeys {
  vendor: Partial<Vendor> & { id: string };
}

function matchKeysOf(vendor: Partial<Vendor>): VendorMatchKeys {
  return {
    rfc: normalizeFiscalId(vendor.rfc),
    tax_id: normalizeFiscalId(vendor.tax_id),
    company: normalizeVendorName(companyOf(vendor)),
    banks: bankIdsOf(vendor),
  };
}

/** Normaliza el catálogo una sola vez para comparar muchos proveedores contra él. */
export function indexVendors(
  catalog: Array<Partial<Vendor> & { id: string }>,
): IndexedVendor[] {
  return catalog
    .filter((vendor) => vendor.id)
    .map((vendor) => ({ vendor, ...matchKeysOf(vendor) }));
}

export function findSimilarVendors(
  vendor: Partial<Vendor> & { id?: string },
  catalog: Array<Partial<Vendor> & { id: string }>,
  limit = SIMILAR_MATCH_LIMIT,
): VendorSimilarMatch[] {
  return findSimilarInIndex(vendor, indexVendors(catalog), limit);
}

export function findSimilarInIndex(
  vendor: Partial<Vendor> & { id?: string },
  index: IndexedVendor[],
  limit = SIMILAR_MATCH_LIMIT,
): VendorSimilarMatch[] {
  const own = matchKeysOf(vendor);
  const matches: VendorSimilarMatch[] = [];
  for (const entry of index) {
    const other = entry.vendor;
    if (other.id === vendor.id) {
      continue;
    }
    const reasons: VendorMatchReason[] = [];
    let score = 0;
    if (fiscalIdsLookSimilar(own.rfc, entry.rfc)) {
      reasons.push('rfc');
      score = Math.max(score, own.rfc === entry.rfc ? 100 : 92);
    }
    if (fiscalIdsLookSimilar(own.tax_id, entry.tax_id)) {
      reasons.push('tax_id');
      score = Math.max(score, own.tax_id === entry.tax_id ? 100 : 92);
    }
    if (own.banks.some((id) => entry.banks.includes(id))) {
      reasons.push('bank');
      score = Math.max(score, 95);
    }
    if (namesLookSimilar(own.company, entry.company)) {
      reasons.push('company');
      score = Math.max(score, 82);
    }
    if (!reasons.length) {
      continue;
    }
    matches.push({
      id: other.id,
      name: vendorCompanyName(other),
      company_name: other.company_name ?? null,
      rfc: other.rfc ?? null,
      tax_id: other.tax_id ?? null,
      match_reasons: reasons,
      score,
    });
  }
  return matches.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function pickBestSimilarVendor<T extends { id: string }>(
  matches: VendorSimilarMatch[],
  catalog: T[],
  purchaseCounts: Map<string, number>,
  completeness: Map<string, number>,
): T | null {
  if (!matches.length) {
    return null;
  }
  const ranked = [...matches].sort((a, b) => {
    const po = (purchaseCounts.get(b.id) ?? 0) - (purchaseCounts.get(a.id) ?? 0);
    if (po) return po;
    const complete = (completeness.get(b.id) ?? 0) - (completeness.get(a.id) ?? 0);
    if (complete) return complete;
    return b.score - a.score;
  });
  return catalog.find((item) => item.id === ranked[0].id) ?? null;
}
