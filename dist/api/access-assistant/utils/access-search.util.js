"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchBest = searchBest;
exports.pickOne = pickOne;
const common_1 = require("@nestjs/common");
const agent_input_util_1 = require("../../ai/utils/agent-input.util");
const COMMON = new Set([
    'de',
    'del',
    'la',
    'las',
    'el',
    'los',
    'en',
    'y',
    'a',
    'al',
    'un',
    'una',
    'lo',
    'que',
    'para',
    'con',
    'ver',
    'poder',
    'permiso',
    'permisos',
    'seccion',
]);
const stem = (word) => word.length > 5 && word.endsWith('es')
    ? word.slice(0, -2)
    : word.length > 4 && word.endsWith('s')
        ? word.slice(0, -1)
        : word;
function searchBest(items, text, search) {
    const words = (0, agent_input_util_1.normalizeText)(search)
        .split(/[^a-z0-9ñ_@.]+/)
        .filter((word) => word && !COMMON.has(word))
        .map(stem);
    if (!words.length)
        return items;
    const scored = items
        .map((item) => {
        const target = (0, agent_input_util_1.normalizeText)(text(item));
        return {
            item,
            score: words.filter((word) => target.includes(word)).length,
        };
    })
        .filter(({ score }) => score > 0);
    const best = Math.max(0, ...scored.map(({ score }) => score));
    return scored.filter(({ score }) => score === best).map(({ item }) => item);
}
function pickOne(items, names, show, search, what) {
    const wanted = (0, agent_input_util_1.normalizeText)(search);
    if (!wanted)
        throw new common_1.BadRequestException(`Falta ${what}.`);
    const exact = items.filter((item) => names(item).some((name) => (0, agent_input_util_1.normalizeText)(name) === wanted));
    const words = wanted.split(' ');
    const found = exact.length
        ? exact
        : items.filter((item) => words.every((word) => (0, agent_input_util_1.normalizeText)(names(item).join(' ')).includes(word)));
    if (found.length === 1)
        return found[0];
    if (!found.length)
        throw new common_1.BadRequestException(`No encontré ${what} «${search}» en tu empresa.`);
    throw new common_1.BadRequestException(`Hay varios que coinciden con «${search}»: ${found.slice(0, 8).map(show).join('; ')}. Pregunta cuál es.`);
}
//# sourceMappingURL=access-search.util.js.map