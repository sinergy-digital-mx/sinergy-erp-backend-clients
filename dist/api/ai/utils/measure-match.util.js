"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UNCONFIRMED_MEASURE_MAX = void 0;
exports.measures = measures;
exports.compareMeasures = compareMeasures;
exports.measuredScore = measuredScore;
const order_match_util_1 = require("./order-match.util");
exports.UNCONFIRMED_MEASURE_MAX = 0.74;
function measures(text) {
    const clean = String(text ?? '')
        .toLowerCase()
        .replace(/(\d["']?)\s*x\s*(?=[\d.])/g, '$1 ');
    const found = clean.match(/(?<![a-z\d./])(?:\d+\/\d+|\d*\.\d+|\d+)/g) ?? [];
    return Array.from(new Set(found.map(measureKey)));
}
function measureKey(value) {
    const [top, bottom] = value.split('/').map(Number);
    if (bottom && top < bottom)
        return String(Math.round((top / bottom) * 1000) / 1000);
    return bottom !== undefined ? value : String(Number(value));
}
function compareMeasures(ref, name) {
    const wanted = measures(ref);
    const offered = measures(name);
    if (!wanted.length && !offered.length)
        return { status: 'none', shared: 1 };
    const hits = wanted.filter((item) => offered.includes(item)).length;
    const shared = hits / Math.max(wanted.length, offered.length);
    return { status: wanted.length > 0 && hits === wanted.length ? 'same' : 'different', shared };
}
function measuredScore(ref, product) {
    const wanted = (0, order_match_util_1.normalizeText)(ref);
    if (wanted && wanted === (0, order_match_util_1.normalizeText)(product.name))
        return 1;
    const score = (0, order_match_util_1.matchScore)(ref, product);
    if (!score)
        return 0;
    if ([product.sku, product.external_sku].some((sku) => sku && (0, order_match_util_1.normalizeText)(sku) === wanted))
        return 1;
    const { status, shared } = compareMeasures(ref, product.name);
    if (status === 'none')
        return Math.min(score, 0.98);
    const weighted = Math.round(score * (0.7 + 0.3 * shared) * 100) / 100;
    return Math.min(weighted, status === 'same' ? 0.98 : exports.UNCONFIRMED_MEASURE_MAX);
}
//# sourceMappingURL=measure-match.util.js.map