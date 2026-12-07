import { checkSpam, normalizePhone, SlidingWindowLimiter, splitFullName } from '../public-lead-guards.util';

describe('public lead guards', () => {
  const now = 1_765_000_000_000;
  const base = { name: 'Ana Torres', message: 'Queremos un punto de venta.', started_at: now - 20_000 };

  it('acepta un envío normal', () => {
    expect(checkSpam(base, now)).toEqual({ spam: false });
  });

  it('descarta si el campo trampa trae algo', () => {
    expect(checkSpam({ ...base, website: 'http://spam.io' }, now)).toEqual({ spam: true, reason: 'honeypot' });
  });

  it('descarta si se llenó demasiado rápido o el formulario es viejo', () => {
    expect(checkSpam({ ...base, started_at: now - 500 }, now)).toEqual({ spam: true, reason: 'too_fast' });
    expect(checkSpam({ ...base, started_at: now - 2 * 24 * 60 * 60 * 1000 }, now)).toEqual({ spam: true, reason: 'stale_form' });
  });

  it('descarta mensajes con muchas ligas o ligas en el nombre', () => {
    const msg = 've https://a.co https://b.co www.c.co';
    expect(checkSpam({ ...base, message: msg }, now)).toEqual({ spam: true, reason: 'too_many_links' });
    expect(checkSpam({ ...base, name: 'www.casino.com' }, now)).toEqual({ spam: true, reason: 'link_in_name' });
  });

  it('limita por ventana de tiempo', () => {
    const limiter = new SlidingWindowLimiter();
    const results = [1, 2, 3].map(() => limiter.hit('ip:1', 60_000, 2, now));
    expect(results).toEqual([true, true, false]);
    expect(limiter.hit('ip:1', 60_000, 2, now + 61_000)).toBe(true);
  });

  it('separa nombre y apellido', () => {
    expect(splitFullName('  Ana   María Torres ')).toEqual({ name: 'Ana María', lastname: 'Torres' });
    expect(splitFullName('Ana')).toEqual({ name: 'Ana', lastname: '' });
  });

  it('normaliza el teléfono', () => {
    expect(normalizePhone('664 123 4567')).toEqual({ phone: '+52 6641234567', code: '+52', country: 'MX' });
    expect(normalizePhone('+1 (619) 555-0100')).toEqual({ phone: '+1 6195550100', code: '+1', country: 'US' });
    expect(normalizePhone('')).toEqual({ phone: '', code: '+52', country: 'MX' });
  });
});
