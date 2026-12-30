"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.daysBetween = void 0;
exports.commonWords = commonWords;
exports.matchMovements = matchMovements;
const ledger_postings_util_1 = require("./ledger-postings.util");
const MAX_DAYS = 5;
const daysBetween = (a, b) => Math.abs(Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000;
exports.daysBetween = daysBetween;
const words = (text) => new Set(text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter((word) => word.length >= 4 && !COMMON.has(word)));
const COMMON = new Set(['PAGO', 'SPEI', 'TRANSFERENCIA', 'DEPOSITO', 'RETIRO', 'CUENTA', 'BANCO', 'ENVIADO', 'RECIBIDO', 'MEXICO', 'TIJUANA', 'PRUEBA', 'FACTURA', 'COBRANZA']);
function commonWords(a, b) {
    const other = words(b);
    return [...words(a)].filter((word) => other.has(word)).length;
}
function matchMovements(movements, candidates, available) {
    const result = new Map();
    const left = new Map(available);
    const fits = (entryId, amount) => {
        const rest = left.get(entryId) ?? 0;
        return Math.sign(rest) === Math.sign(amount) && Math.abs(rest) + 0.005 >= Math.abs(amount);
    };
    const options = (movement) => {
        const byEntry = new Map();
        for (const candidate of candidates) {
            if (Math.abs(candidate.amount - movement.amount) >= 0.005 || !fits(candidate.entry_id, movement.amount))
                continue;
            if ((0, exports.daysBetween)(candidate.date, movement.date) > MAX_DAYS)
                continue;
            const known = byEntry.get(candidate.entry_id);
            if (!known || commonWords(movement.text, candidate.text) > commonWords(movement.text, known.text)) {
                byEntry.set(candidate.entry_id, candidate);
            }
        }
        return [...byEntry.values()];
    };
    const take = (movement, entryId) => {
        result.set(movement.id, entryId);
        left.set(entryId, (0, ledger_postings_util_1.round2)((left.get(entryId) ?? 0) - movement.amount));
    };
    for (const byText of [true, false]) {
        let progress = true;
        while (progress) {
            progress = false;
            const pending = movements.filter((movement) => !result.has(movement.id)).map((movement) => ({ movement, found: options(movement) }));
            for (const { movement, found } of pending) {
                const current = found.filter((candidate) => fits(candidate.entry_id, movement.amount));
                let chosen = null;
                if (byText) {
                    const scored = current
                        .map((candidate) => ({ candidate, score: commonWords(movement.text, candidate.text) }))
                        .sort((a, b) => b.score - a.score);
                    if (scored[0]?.score > 0 && scored[0].score > (scored[1]?.score ?? 0))
                        chosen = scored[0].candidate.entry_id;
                }
                else if (current.length === 1) {
                    const entryId = current[0].entry_id;
                    const rivals = pending.filter((other) => other.movement !== movement &&
                        !result.has(other.movement.id) &&
                        other.found.some((candidate) => candidate.entry_id === entryId) &&
                        Math.abs(left.get(entryId) ?? 0) + 0.005 < Math.abs(movement.amount + other.movement.amount));
                    if (!rivals.length)
                        chosen = entryId;
                }
                if (chosen) {
                    take(movement, chosen);
                    progress = true;
                }
            }
        }
    }
    return result;
}
//# sourceMappingURL=bank-match.util.js.map