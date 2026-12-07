"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SlidingWindowLimiter = void 0;
exports.checkSpam = checkSpam;
exports.splitFullName = splitFullName;
exports.normalizePhone = normalizePhone;
const public_leads_config_1 = require("../public-leads.config");
class SlidingWindowLimiter {
    hits = new Map();
    hit(key, windowMs, max, now = Date.now()) {
        const recent = (this.hits.get(key) ?? []).filter((t) => now - t < windowMs);
        if (recent.length >= max) {
            this.hits.set(key, recent);
            return false;
        }
        recent.push(now);
        this.hits.set(key, recent);
        if (this.hits.size > 50_000)
            this.prune(now);
        return true;
    }
    prune(now) {
        for (const [key, times] of this.hits) {
            if (!times.some((t) => now - t < 24 * 60 * 60 * 1000))
                this.hits.delete(key);
        }
    }
}
exports.SlidingWindowLimiter = SlidingWindowLimiter;
function checkSpam(input, now = Date.now()) {
    if (input.website && input.website.trim() !== '')
        return { spam: true, reason: 'honeypot' };
    const elapsed = now - input.started_at;
    if (!Number.isFinite(elapsed) || elapsed < public_leads_config_1.PUBLIC_LEAD_LIMITS.minFillMs)
        return { spam: true, reason: 'too_fast' };
    if (elapsed > public_leads_config_1.PUBLIC_LEAD_LIMITS.maxFillMs)
        return { spam: true, reason: 'stale_form' };
    const links = (input.message.match(/https?:\/\/|www\./gi) ?? []).length;
    if (links > public_leads_config_1.PUBLIC_LEAD_LIMITS.maxLinksInMessage)
        return { spam: true, reason: 'too_many_links' };
    if (/https?:\/\/|www\./i.test(input.name))
        return { spam: true, reason: 'link_in_name' };
    return { spam: false };
}
function splitFullName(full) {
    const parts = full.replace(/\s+/g, ' ').trim().split(' ');
    if (parts.length === 1)
        return { name: parts[0], lastname: '' };
    const lastname = parts.pop();
    return { name: parts.join(' '), lastname };
}
function normalizePhone(raw) {
    const digits = (raw ?? '').replace(/[^\d+]/g, '');
    if (!digits)
        return { phone: '', code: '+52', country: 'MX' };
    if (digits.startsWith('+1'))
        return { phone: '+1 ' + digits.slice(2), code: '+1', country: 'US' };
    if (digits.startsWith('+52'))
        return { phone: '+52 ' + digits.slice(3), code: '+52', country: 'MX' };
    if (digits.startsWith('+'))
        return { phone: digits, code: digits.slice(0, 3), country: 'MX' };
    return { phone: '+52 ' + digits.slice(-10), code: '+52', country: 'MX' };
}
//# sourceMappingURL=public-lead-guards.util.js.map