import { AudienceCandidate, buildAudience, tidyName } from './audience.util';

const person = (email: string | null, extra: Partial<AudienceCandidate> = {}): AudienceCandidate => ({
  source: 'customer', source_id: '1', email, name: 'JUAN CARLOS', lastname: 'PÉREZ', ...extra,
});

describe('buildAudience', () => {
  it('quita vacíos, inválidos, repetidos y bajas, y cuenta cada caso', () => {
    const { members, summary } = buildAudience(
      [
        person('Juan@Correo.com '),
        person('juan@correo.com', { source: 'lead' }),
        person(''),
        person(null),
        person('sin-arroba'),
        person('roto@@x.com'),
        person('baja@correo.com'),
        person('baja@correo.com'),
        person('web@sitio.mx', { source: 'lead', origin: 'Google' }),
      ],
      new Set(['baja@correo.com']),
    );
    expect(members.map((member) => member.email)).toEqual(['juan@correo.com', 'web@sitio.mx']);
    expect(summary).toMatchObject({ total: 2, customers: 1, leads: 1, without_email: 2, invalid: 2, duplicated: 2, suppressed: 1 });
    expect(summary.lead_origins).toEqual([{ origin: 'Google', count: 1 }]);
    expect(members[0]).toMatchObject({ first_name: 'Juan Carlos', full_name: 'Juan Carlos Pérez', source: 'customer' });
  });

  it('usa el primer correo que sirva cuando el campo trae varios', () => {
    expect(buildAudience([person('x; ana@correo.com, beto@correo.com')], new Set()).members[0].email).toBe('ana@correo.com');
  });

  it('respeta los nombres que ya están bien escritos', () => {
    expect(tidyName('  María  de la O ')).toBe('María de la O');
    expect(tidyName('ÁNGEL PÉREZ-GIL')).toBe('Ángel Pérez-Gil');
  });
});
