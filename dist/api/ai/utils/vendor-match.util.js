"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.vendorCoreName = vendorCoreName;
exports.vendorScore = vendorScore;
exports.matchVendor = matchVendor;
const order_match_util_1 = require("./order-match.util");
const LEGAL_WORDS = new Set([
    's', 'a', 'c', 'v', 'r', 'l', 'p', 'i', 'b', 'de', 'sa', 'cv', 'rl', 'sapi', 'srl', 'spr', 'sc', 'ac',
    'co', 'ltd', 'limited', 'inc', 'llc', 'corp', 'corporation', 'company', 'pte', 'gmbh', 'int', 'international',
]);
function vendorCoreName(value) {
    const words = (0, order_match_util_1.normalizeText)(value).split(' ').filter(Boolean);
    while (words.length > 1 && LEGAL_WORDS.has(words[words.length - 1]))
        words.pop();
    return words.join(' ');
}
function compactRfc(value) {
    return String(value ?? '').toUpperCase().replace(/[^A-Z0-9&Ñ]/g, '');
}
function vendorScore(hint, vendor) {
    const target = vendorCoreName(hint);
    if (!target)
        return 0;
    const names = [vendor.name, vendor.company_name, vendor.legal_name, vendor.razon_social].map(vendorCoreName).filter(Boolean);
    let best = 0;
    for (const name of names) {
        if (name.replace(/ /g, '') === target.replace(/ /g, ''))
            return 1;
        best = Math.max(best, Math.min(0.95, (0, order_match_util_1.matchScore)(target, { name })), Math.min(0.95, (0, order_match_util_1.matchScore)(name, { name: target })));
    }
    return best;
}
function matchVendor(hint, rfc, vendors, max = 5) {
    const wanted = compactRfc(rfc);
    const byRfc = wanted.length >= 9 ? vendors.filter((row) => [row.rfc, row.tax_id].some((id) => compactRfc(id) === wanted)) : [];
    if (byRfc.length === 1)
        return { status: 'found', selected: byRfc[0], options: [] };
    const scored = (byRfc.length ? byRfc : vendors)
        .map((vendor) => ({ vendor, score: vendorScore(hint, vendor) }))
        .filter((item) => byRfc.length > 0 || item.score >= 0.5)
        .sort((a, b) => b.score - a.score)
        .slice(0, max);
    if (!scored.length)
        return { status: 'not_found', selected: null, options: [] };
    if ((0, order_match_util_1.obviousMatch)(scored.map((item) => item.score)) === 'found') {
        return { status: 'found', selected: scored[0].vendor, options: [] };
    }
    return { status: 'ambiguous', selected: null, options: scored.map((item) => item.vendor) };
}
//# sourceMappingURL=vendor-match.util.js.map