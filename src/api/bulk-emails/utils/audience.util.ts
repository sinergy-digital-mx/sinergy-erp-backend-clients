import { EMAIL_PATTERN } from '../bulk-emails.constants';

export interface AudienceCandidate {
  source: 'customer' | 'lead' | 'extra';
  source_id: string | null;
  email: string | null;
  name: string | null;
  lastname?: string | null;
  company?: string | null;
  /** De dónde salió el prospecto (importación, sitio web…). */
  origin?: string | null;
}

export interface AudienceMember {
  source: AudienceCandidate['source'];
  source_id: string | null;
  email: string;
  first_name: string;
  full_name: string;
  company: string;
}

export interface AudienceSummary {
  /** Los que sí lo van a recibir. */
  total: number;
  customers: number;
  leads: number;
  extra: number;
  without_email: number;
  invalid: number;
  duplicated: number;
  suppressed: number;
  /** Prospectos por origen, para avisar si vienen de una importación. */
  lead_origins: Array<{ origin: string; count: number }>;
}

/** «JUAN CARLOS» → «Juan Carlos». Lo que ya trae minúsculas se respeta. */
export function tidyName(value: string | null | undefined): string {
  const text = (value ?? '').replace(/\s+/g, ' ').trim();
  if (!text || text !== text.toLocaleUpperCase('es-MX')) return text;
  return text.toLocaleLowerCase('es-MX').replace(/(^|[\s.'-])(\p{L})/gu, (_match, before: string, letter: string) => before + letter.toLocaleUpperCase('es-MX'));
}

/** Quita vacíos, inválidos, repetidos y bajas. En los repetidos se queda el primero de la lista. */
export function buildAudience(
  candidates: readonly AudienceCandidate[],
  suppressed: ReadonlySet<string>,
): { members: AudienceMember[]; summary: AudienceSummary } {
  const members = new Map<string, AudienceMember>();
  const origins = new Map<string, number>();
  const blocked = new Set<string>();
  const summary: AudienceSummary = {
    total: 0, customers: 0, leads: 0, extra: 0, without_email: 0, invalid: 0, duplicated: 0, suppressed: 0, lead_origins: [],
  };
  for (const candidate of candidates) {
    const raw = (candidate.email ?? '').trim();
    if (!raw) {
      summary.without_email++;
      continue;
    }
    // Un campo con varios correos: se usa el primero que sirva.
    const email = raw.toLowerCase().split(/[\s,;/]+/).find((part) => part.length <= 254 && EMAIL_PATTERN.test(part));
    if (!email) {
      summary.invalid++;
      continue;
    }
    if (members.has(email) || blocked.has(email)) {
      summary.duplicated++;
      continue;
    }
    if (suppressed.has(email)) {
      blocked.add(email);
      summary.suppressed++;
      continue;
    }
    const first = tidyName(candidate.name);
    members.set(email, {
      source: candidate.source,
      source_id: candidate.source_id,
      email,
      first_name: first.slice(0, 255),
      full_name: [first, tidyName(candidate.lastname)].filter(Boolean).join(' ').slice(0, 255),
      company: (candidate.company ?? '').trim().slice(0, 255),
    });
    if (candidate.source === 'customer') summary.customers++;
    else if (candidate.source === 'extra') summary.extra++;
    else {
      summary.leads++;
      const origin = candidate.origin?.trim() || 'Sin origen';
      origins.set(origin, (origins.get(origin) ?? 0) + 1);
    }
  }
  summary.total = members.size;
  summary.lead_origins = [...origins].map(([origin, count]) => ({ origin, count })).sort((a, b) => b.count - a.count).slice(0, 5);
  return { members: [...members.values()], summary };
}
