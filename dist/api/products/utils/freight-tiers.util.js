"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeFreightTiers = normalizeFreightTiers;
function normalizeFreightTiers(tiers) {
    const sorted = tiers
        .map((tier) => ({ pieces: Number(tier.pieces), price: Math.round(Number(tier.price) * 100) / 100 }))
        .sort((a, b) => a.pieces - b.pieces);
    const repeated = sorted.find((tier, index) => index > 0 && sorted[index - 1].pieces === tier.pieces);
    return { tiers: sorted, duplicated: repeated?.pieces ?? null };
}
//# sourceMappingURL=freight-tiers.util.js.map