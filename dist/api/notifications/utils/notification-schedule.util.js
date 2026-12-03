"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isValidSendTime = isValidSendTime;
exports.isValidTimeZone = isValidTimeZone;
exports.resolveTimeZone = resolveTimeZone;
exports.recommendedSendTimes = recommendedSendTimes;
exports.normalizeSendTimes = normalizeSendTimes;
exports.localParts = localParts;
exports.localDateKey = localDateKey;
exports.localToday = localToday;
exports.slotKey = slotKey;
exports.latestDueSlot = latestDueSlot;
exports.shouldRunSlot = shouldRunSlot;
exports.daysBetweenDateKeys = daysBetweenDateKeys;
exports.isRepeatAllowed = isRepeatAllowed;
exports.scheduleSummary = scheduleSummary;
exports.manualSlotKey = manualSlotKey;
const notifications_constants_1 = require("../notifications.constants");
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
function isValidSendTime(value) {
    return typeof value === 'string' && TIME_RE.test(value);
}
function isValidTimeZone(value) {
    if (typeof value !== 'string' || !value.trim())
        return false;
    try {
        new Intl.DateTimeFormat('en-US', { timeZone: value });
        return true;
    }
    catch {
        return false;
    }
}
function resolveTimeZone(value) {
    return isValidTimeZone(value) ? value : notifications_constants_1.DEFAULT_NOTIFICATION_TIMEZONE;
}
function recommendedSendTimes(timesPerDay) {
    return [...notifications_constants_1.RECOMMENDED_SEND_TIMES[timesPerDay === 2 ? 2 : 1]];
}
function normalizeSendTimes(timesPerDay, sendTimes) {
    const count = timesPerDay === 2 ? 2 : 1;
    const given = Array.isArray(sendTimes) ? sendTimes.filter(isValidSendTime) : [];
    const unique = [...new Set(given)].sort();
    if (unique.length >= count)
        return unique.slice(0, count);
    const filled = [...unique];
    for (const time of recommendedSendTimes(count)) {
        if (filled.length >= count)
            break;
        if (!filled.includes(time))
            filled.push(time);
    }
    return filled.sort();
}
function localParts(now, timeZone) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: resolveTimeZone(timeZone),
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(now);
    const read = (type) => Number(parts.find((part) => part.type === type)?.value);
    const hour = read('hour');
    return {
        year: read('year'),
        month: read('month'),
        day: read('day'),
        hour: hour === 24 ? 0 : hour,
        minute: read('minute'),
    };
}
const pad = (value) => String(value).padStart(2, '0');
function localDateKey(now, timeZone) {
    const p = localParts(now, timeZone);
    return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}
function localToday(now, timeZone) {
    const p = localParts(now, timeZone);
    return new Date(p.year, p.month - 1, p.day);
}
function slotKey(dateKey, time) {
    return `${dateKey}T${time}`;
}
function latestDueSlot(sendTimes, now, timeZone) {
    const p = localParts(now, timeZone);
    const current = `${pad(p.hour)}:${pad(p.minute)}`;
    const due = sendTimes.filter((time) => isValidSendTime(time) && time <= current).sort();
    if (!due.length)
        return null;
    return slotKey(`${p.year}-${pad(p.month)}-${pad(p.day)}`, due[due.length - 1]);
}
function shouldRunSlot(slot, lastSlotKey) {
    if (!slot)
        return false;
    return !lastSlotKey || slot > lastSlotKey;
}
function daysBetweenDateKeys(a, b) {
    const toUtc = (key) => {
        const [y, m, d] = key.slice(0, 10).split('-').map(Number);
        return Date.UTC(y, m - 1, d);
    };
    return Math.round((toUtc(b) - toUtc(a)) / 86400000);
}
function isRepeatAllowed(lastSentDateKey, todayKey, repeatEveryDays) {
    if (!lastSentDateKey)
        return true;
    const gap = daysBetweenDateKeys(lastSentDateKey, todayKey);
    if (gap <= 0)
        return true;
    return gap >= Math.max(1, Math.floor(repeatEveryDays || 1));
}
function scheduleSummary(sendTimes) {
    const times = [...sendTimes].sort();
    if (!times.length)
        return 'Sin horario';
    const label = times.length === 1 ? '1 vez al día' : `${times.length} veces al día`;
    return `${label} · ${times.join(' y ')}`;
}
function manualSlotKey(now, timeZone) {
    const p = localParts(now, timeZone);
    return `manual:${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}
//# sourceMappingURL=notification-schedule.util.js.map