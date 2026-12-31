"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tidyName = tidyName;
exports.buildAudience = buildAudience;
const bulk_emails_constants_1 = require("../bulk-emails.constants");
function tidyName(value) {
    const text = (value ?? '').replace(/\s+/g, ' ').trim();
    if (!text || text !== text.toLocaleUpperCase('es-MX'))
        return text;
    return text.toLocaleLowerCase('es-MX').replace(/(^|[\s.'-])(\p{L})/gu, (_match, before, letter) => before + letter.toLocaleUpperCase('es-MX'));
}
function buildAudience(candidates, suppressed) {
    const members = new Map();
    const origins = new Map();
    const blocked = new Set();
    const summary = {
        total: 0, customers: 0, leads: 0, extra: 0, without_email: 0, invalid: 0, duplicated: 0, suppressed: 0, lead_origins: [],
    };
    for (const candidate of candidates) {
        const raw = (candidate.email ?? '').trim();
        if (!raw) {
            summary.without_email++;
            continue;
        }
        const email = raw.toLowerCase().split(/[\s,;/]+/).find((part) => part.length <= 254 && bulk_emails_constants_1.EMAIL_PATTERN.test(part));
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
        if (candidate.source === 'customer')
            summary.customers++;
        else if (candidate.source === 'extra')
            summary.extra++;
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
//# sourceMappingURL=audience.util.js.map