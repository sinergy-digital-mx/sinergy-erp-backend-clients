import { PUBLIC_LEAD_LIMITS } from '../public-leads.config';

/** Ventana deslizante en memoria por clave (IP o correo). Suficiente para una instancia del API. */
export class SlidingWindowLimiter {
  private readonly hits = new Map<string, number[]>();

  /** Registra un intento y dice si sigue dentro del límite. */
  hit(key: string, windowMs: number, max: number, now = Date.now()): boolean {
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    if (this.hits.size > 50_000) this.prune(now);
    return true;
  }

  private prune(now: number): void {
    for (const [key, times] of this.hits) {
      if (!times.some((t) => now - t < 24 * 60 * 60 * 1000)) this.hits.delete(key);
    }
  }
}

export type SpamVerdict = { spam: false } | { spam: true; reason: string };

/**
 * Reglas para detectar envíos automáticos. Si algo falla se responde "ok" sin guardar,
 * para no darle pistas al bot.
 */
export function checkSpam(
  input: { website?: string; started_at: number; message: string; name: string },
  now = Date.now(),
): SpamVerdict {
  if (input.website && input.website.trim() !== '') return { spam: true, reason: 'honeypot' };
  const elapsed = now - input.started_at;
  if (!Number.isFinite(elapsed) || elapsed < PUBLIC_LEAD_LIMITS.minFillMs) return { spam: true, reason: 'too_fast' };
  if (elapsed > PUBLIC_LEAD_LIMITS.maxFillMs) return { spam: true, reason: 'stale_form' };
  const links = (input.message.match(/https?:\/\/|www\./gi) ?? []).length;
  if (links > PUBLIC_LEAD_LIMITS.maxLinksInMessage) return { spam: true, reason: 'too_many_links' };
  if (/https?:\/\/|www\./i.test(input.name)) return { spam: true, reason: 'link_in_name' };
  return { spam: false };
}

/** "Ana María Torres" → { name: 'Ana María', lastname: 'Torres' }. */
export function splitFullName(full: string): { name: string; lastname: string } {
  const parts = full.replace(/\s+/g, ' ').trim().split(' ');
  if (parts.length === 1) return { name: parts[0], lastname: '' };
  const lastname = parts.pop() as string;
  return { name: parts.join(' '), lastname };
}

/** Teléfono a formato "+52 6641234567" con lada y país; sin teléfono, vacío. */
export function normalizePhone(raw?: string): { phone: string; code: string; country: string } {
  const digits = (raw ?? '').replace(/[^\d+]/g, '');
  if (!digits) return { phone: '', code: '+52', country: 'MX' };
  if (digits.startsWith('+1')) return { phone: '+1 ' + digits.slice(2), code: '+1', country: 'US' };
  if (digits.startsWith('+52')) return { phone: '+52 ' + digits.slice(3), code: '+52', country: 'MX' };
  if (digits.startsWith('+')) return { phone: digits, code: digits.slice(0, 3), country: 'MX' };
  return { phone: '+52 ' + digits.slice(-10), code: '+52', country: 'MX' };
}
