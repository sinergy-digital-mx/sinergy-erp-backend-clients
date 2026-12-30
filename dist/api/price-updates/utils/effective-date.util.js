"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TIME_PATTERN = void 0;
exports.localStamp = localStamp;
exports.effectiveInstant = effectiveInstant;
exports.sqlUtc = sqlUtc;
exports.effectiveText = effectiveText;
const TIMEZONE = 'America/Tijuana';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
exports.TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
function localStamp(at) {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(at);
    const get = (type) => parts.find((part) => part.type === type)?.value ?? '';
    return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}
function effectiveInstant(date, time) {
    const wanted = Date.parse(`${date}T${time || '00:00'}:00Z`);
    let instant = wanted;
    for (let i = 0; i < 2; i++)
        instant += wanted - Date.parse(`${localStamp(new Date(instant))}:00Z`);
    return new Date(instant);
}
function sqlUtc(at) {
    return at.toISOString().slice(0, 19).replace('T', ' ');
}
function effectiveText(date, time) {
    const [y, m, d] = date.split('-').map(Number);
    const day = `${MONTHS[m - 1]} ${d} ${String(y).slice(-2)}`;
    if (!time)
        return day;
    const [hour, minute] = time.split(':');
    return `${day}, ${Number(hour) % 12 || 12}:${minute} ${Number(hour) < 12 ? 'am' : 'pm'}`;
}
//# sourceMappingURL=effective-date.util.js.map