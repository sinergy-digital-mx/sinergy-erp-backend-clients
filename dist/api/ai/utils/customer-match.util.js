"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.closestPartSimilarity = closestPartSimilarity;
exports.nameSimilarity = nameSimilarity;
exports.similarCustomers = similarCustomers;
const MIN_SIMILARITY = 0.7;
const MAX_GAP = 0.15;
function compact(value) {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
}
function closestPartSimilarity(query, text) {
    if (!query || !text)
        return 0;
    if (text.includes(query))
        return 1;
    let previous = new Array(text.length + 1).fill(0);
    for (let i = 1; i <= query.length; i += 1) {
        const current = [i];
        for (let j = 1; j <= text.length; j += 1) {
            current[j] = Math.min(previous[j - 1] + (query[i - 1] === text[j - 1] ? 0 : 1), previous[j] + 1, current[j - 1] + 1);
        }
        previous = current;
    }
    return 1 - Math.min(...previous) / query.length;
}
function nameSimilarity(query, name) {
    const target = compact(name);
    const whole = compact(query);
    if (whole.length < 4 || !target)
        return 0;
    const words = query.split(/\s+/).map(compact).filter((word) => word.length >= 3);
    const byWord = words.length > 1
        ? words.reduce((sum, word) => sum + closestPartSimilarity(word, target), 0) / words.length
        : 0;
    return Math.max(closestPartSimilarity(whole, target), byWord);
}
function similarCustomers(query, rows, limit = 5) {
    const scored = rows
        .map((row) => ({
        row,
        score: Math.max(nameSimilarity(query, `${row.name ?? ''} ${row.lastname ?? ''}`), nameSimilarity(query, row.company_name ?? ''), nameSimilarity(query, row.fiscal_razon_social ?? '')),
    }))
        .filter((item) => item.score >= MIN_SIMILARITY)
        .sort((a, b) => b.score - a.score);
    return scored
        .filter((item) => item.score >= scored[0].score - MAX_GAP)
        .slice(0, limit)
        .map((item) => item.row);
}
//# sourceMappingURL=customer-match.util.js.map