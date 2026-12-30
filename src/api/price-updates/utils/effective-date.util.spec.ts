import { effectiveInstant, effectiveText, localStamp, sqlUtc } from './effective-date.util';

describe('effective-date.util', () => {
  it('convierte la hora de Tijuana a UTC en invierno y en verano', () => {
    expect(sqlUtc(effectiveInstant('2026-12-30', '06:00'))).toBe('2026-12-30 14:00:00');
    expect(sqlUtc(effectiveInstant('2026-07-01', '06:00'))).toBe('2026-07-01 13:00:00');
  });

  it('sin hora entra al empezar el día', () => {
    expect(sqlUtc(effectiveInstant('2026-12-30', null))).toBe('2026-12-30 08:00:00');
  });

  it('acierta el día del cambio de horario', () => {
    // Mar 14 2027: a las 2:00 se adelanta a las 3:00. Nov 7 2027: a las 2:00 se atrasa.
    expect(sqlUtc(effectiveInstant('2027-03-14', '00:30'))).toBe('2027-03-14 08:30:00');
    expect(sqlUtc(effectiveInstant('2027-03-14', '06:00'))).toBe('2027-03-14 13:00:00');
    expect(sqlUtc(effectiveInstant('2027-11-07', '06:00'))).toBe('2027-11-07 14:00:00');
  });

  it('ida y vuelta', () => {
    expect(localStamp(effectiveInstant('2026-12-31', '23:45'))).toBe('2026-12-31T23:45');
    expect(localStamp(effectiveInstant('2027-01-01', '00:00'))).toBe('2027-01-01T00:00');
  });

  it('escribe la fecha y la hora', () => {
    expect(effectiveText('2026-12-30', '06:00')).toBe('Dec 30 26, 6:00 am');
    expect(effectiveText('2026-12-30', '00:15')).toBe('Dec 30 26, 12:15 am');
    expect(effectiveText('2026-12-30', '12:00')).toBe('Dec 30 26, 12:00 pm');
    expect(effectiveText('2026-12-30', null)).toBe('Dec 30 26');
  });
});
