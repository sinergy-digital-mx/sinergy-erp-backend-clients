"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PLANNER_ELIGIBLE_STATUSES = exports.PLANNER_TIME_ZONE = void 0;
exports.isRealIsoDate = isRealIsoDate;
exports.addIsoDays = addIsoDays;
exports.mondayOf = mondayOf;
exports.todayInTimeZone = todayInTimeZone;
exports.weekDaysFrom = weekDaysFrom;
exports.bucketPlannerWeek = bucketPlannerWeek;
exports.PLANNER_TIME_ZONE = 'America/Tijuana';
exports.PLANNER_ELIGIBLE_STATUSES = [
    'Creada',
    'Creada PEPS',
    'En Selección',
    'Lista para entrega',
    'Lista para envío',
    'En cola',
    'En Camino',
    'En camión',
];
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
function isRealIsoDate(value) {
    const match = ISO_DATE.exec(value);
    if (!match)
        return false;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day);
}
function addIsoDays(iso, days) {
    const [year, month, day] = iso.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}
function mondayOf(iso) {
    const [year, month, day] = iso.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    const weekday = date.getUTCDay();
    const diff = weekday === 0 ? -6 : 1 - weekday;
    return addIsoDays(iso, diff);
}
function todayInTimeZone(now, timeZone = exports.PLANNER_TIME_ZONE) {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(now);
}
function weekDaysFrom(anchorIso) {
    const start = mondayOf(anchorIso);
    return Array.from({ length: 7 }, (_, index) => addIsoDays(start, index));
}
function compareInbox(left, right) {
    const leftDate = left.tentative_date ?? '9999-99-99';
    const rightDate = right.tentative_date ?? '9999-99-99';
    if (leftDate !== rightDate)
        return leftDate < rightDate ? -1 : 1;
    return left.folio.localeCompare(right.folio, 'es');
}
function compareDay(left, right) {
    const leftOrder = left.sort_order ?? Number.MAX_SAFE_INTEGER;
    const rightOrder = right.sort_order ?? Number.MAX_SAFE_INTEGER;
    if (leftOrder !== rightOrder)
        return leftOrder - rightOrder;
    return left.folio.localeCompare(right.folio, 'es');
}
function bucketPlannerWeek(rows, days) {
    const start = days[0];
    const end = days[days.length - 1];
    const daySet = new Set(days);
    const byDay = new Map(days.map((date) => [date, []]));
    const unscheduled = [];
    let outsideCount = 0;
    for (const row of rows) {
        if (row.planned_date && daySet.has(row.planned_date)) {
            byDay.get(row.planned_date)?.push(row);
            continue;
        }
        if (row.planned_date)
            continue;
        if (row.has_placement || !row.tentative_date) {
            unscheduled.push(row);
            continue;
        }
        if (row.tentative_date >= start && row.tentative_date <= end) {
            byDay.get(row.tentative_date)?.push(row);
            continue;
        }
        outsideCount += 1;
    }
    unscheduled.sort(compareInbox);
    for (const items of byDay.values())
        items.sort(compareDay);
    return {
        week_start: start,
        week_end: end,
        outside_count: outsideCount,
        unscheduled,
        days: days.map((date) => ({ date, items: byDay.get(date) ?? [] })),
    };
}
//# sourceMappingURL=planner-week.util.js.map