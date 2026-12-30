"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildProductVocabulary = buildProductVocabulary;
exports.loadProductVocabulary = loadProductVocabulary;
exports.correctProductSearch = correctProductSearch;
exports.findCorrectedProductSearch = findCorrectedProductSearch;
const order_match_util_1 = require("../../ai/utils/order-match.util");
function buildProductVocabulary(names) {
    const vocabulary = new Map();
    for (const name of names) {
        for (const word of new Set((0, order_match_util_1.normalizeText)(name).split(' '))) {
            if (word)
                vocabulary.set(word, (vocabulary.get(word) ?? 0) + 1);
        }
    }
    return vocabulary;
}
async function loadProductVocabulary(query, tenantId) {
    const rows = await query('SELECT name FROM products WHERE tenant_id = ? AND is_active = 1', [tenantId]);
    return buildProductVocabulary(rows.map((row) => row.name));
}
function editDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max)
        return max + 1;
    let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i += 1) {
        const current = [i];
        for (let j = 1; j <= b.length; j += 1) {
            current[j] = Math.min(previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), previous[j] + 1, current[j - 1] + 1);
        }
        if (Math.min(...current) > max)
            return max + 1;
        previous = current;
    }
    return previous[b.length];
}
function correctProductSearch(search, vocabulary) {
    const words = (0, order_match_util_1.normalizeText)(search).split(' ').filter(Boolean);
    const known = Array.from(vocabulary.keys());
    let changed = false;
    const corrected = words.map((word) => {
        if (word.length < 4 || /\d/.test(word) || known.some((item) => item.includes(word)))
            return word;
        const max = word.length >= 6 ? 2 : 1;
        let best = null;
        for (const [item, count] of vocabulary) {
            if (item.length < 4 || /\d/.test(item))
                continue;
            const distance = editDistance(word, item, max);
            if (distance > max)
                continue;
            if (!best || distance < best.distance || (distance === best.distance && count > best.count)) {
                best = { word: item, distance, count };
            }
        }
        if (!best)
            return word;
        changed = true;
        return best.word;
    });
    return changed ? corrected.join(' ') : null;
}
async function findCorrectedProductSearch(query, tenantId, search) {
    const text = String(search ?? '').trim();
    if (text.length < 4 || text.endsWith('!'))
        return null;
    return correctProductSearch(text, await loadProductVocabulary(query, tenantId));
}
//# sourceMappingURL=product-search-correction.util.js.map