import {
  daysBetweenDateKeys,
  isRepeatAllowed,
  latestDueSlot,
  localDateKey,
  manualSlotKey,
  normalizeSendTimes,
  recommendedSendTimes,
  resolveTimeZone,
  scheduleSummary,
  shouldRunSlot,
  slotKey,
} from './notification-schedule.util';
import { isNotificationsSchedulerEnabled } from '../services/notification-scheduler.service';

// 2026-12-02 18:30 UTC = 10:30 en Tijuana (PST, UTC-8).
const NOW = new Date('2026-12-02T18:30:00Z');
const TZ = 'America/Tijuana';

describe('notification-schedule.util', () => {
  it('horarios recomendados: 1 vez → 10:00; 2 veces → 10:00 y 17:00', () => {
    expect(recommendedSendTimes(1)).toEqual(['10:00']);
    expect(recommendedSendTimes(2)).toEqual(['10:00', '17:00']);
    expect(normalizeSendTimes(1)).toEqual(['10:00']);
    expect(normalizeSendTimes(2)).toEqual(['10:00', '17:00']);
  });

  it('respeta horarios propios, los ordena y completa los que faltan', () => {
    expect(normalizeSendTimes(2, ['18:15', '09:30'])).toEqual(['09:30', '18:15']);
    expect(normalizeSendTimes(1, ['08:45', '19:00'])).toEqual(['08:45']);
    expect(normalizeSendTimes(2, ['08:00'])).toEqual(['08:00', '10:00']);
    expect(normalizeSendTimes(2, ['25:00', 'x', '10:00'])).toEqual(['10:00', '17:00']);
  });

  it('calcula el horario en la zona de la regla, no la del servidor', () => {
    expect(localDateKey(NOW, TZ)).toBe('2026-12-02');
    expect(latestDueSlot(['10:00', '17:00'], NOW, TZ)).toBe('2026-12-02T10:00');
    // En Ciudad de México ya son 12:30.
    expect(latestDueSlot(['12:00'], NOW, 'America/Mexico_City')).toBe('2026-12-02T12:00');
    // Antes del primer horario no hay nada que mandar.
    expect(latestDueSlot(['11:00', '17:00'], NOW, TZ)).toBeNull();
    // Si ya pasaron ambos, solo el más reciente.
    expect(latestDueSlot(['10:00', '17:00'], new Date('2026-12-03T02:00:00Z'), TZ)).toBe('2026-12-02T17:00');
  });

  it('zona inválida → America/Tijuana', () => {
    expect(resolveTimeZone('Mars/Base')).toBe(TZ);
    expect(resolveTimeZone(null)).toBe(TZ);
  });

  it('clave de horario y deduplicación', () => {
    expect(slotKey('2026-12-02', '10:00')).toBe('2026-12-02T10:00');
    expect(shouldRunSlot('2026-12-02T10:00', null)).toBe(true);
    expect(shouldRunSlot('2026-12-02T10:00', '2026-12-02T10:00')).toBe(false);
    expect(shouldRunSlot('2026-12-02T17:00', '2026-12-02T10:00')).toBe(true);
    expect(shouldRunSlot('2026-12-02T10:00', '2026-12-02T17:00')).toBe(false);
    expect(shouldRunSlot(null, null)).toBe(false);
    expect(manualSlotKey(NOW, TZ)).toBe('manual:2026-12-02T10:30');
  });

  it('repetición cada N días (mismo día sí, otro horario)', () => {
    expect(daysBetweenDateKeys('2026-11-30', '2026-12-02')).toBe(2);
    expect(isRepeatAllowed(null, '2026-12-02', 3)).toBe(true);
    expect(isRepeatAllowed('2026-12-02', '2026-12-02', 3)).toBe(true);
    expect(isRepeatAllowed('2026-12-01', '2026-12-02', 1)).toBe(true);
    expect(isRepeatAllowed('2026-12-01', '2026-12-02', 3)).toBe(false);
    expect(isRepeatAllowed('2026-11-29', '2026-12-02', 3)).toBe(true);
  });

  it('resumen del horario', () => {
    expect(scheduleSummary(['17:00', '10:00'])).toBe('2 veces al día · 10:00 y 17:00');
    expect(scheduleSummary(['10:00'])).toBe('1 vez al día · 10:00');
  });

  it('interruptor del scheduler', () => {
    expect(isNotificationsSchedulerEnabled(undefined)).toBe(true);
    expect(isNotificationsSchedulerEnabled('true')).toBe(true);
    expect(isNotificationsSchedulerEnabled('false')).toBe(false);
    expect(isNotificationsSchedulerEnabled('0')).toBe(false);
  });
});
