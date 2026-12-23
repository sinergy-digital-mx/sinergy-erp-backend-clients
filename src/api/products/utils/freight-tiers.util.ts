import { FreightTier } from '../../../entities/products/freight-list.entity';

/** Ordena por piezas. Regresa el número de piezas repetido, si hay. */
export function normalizeFreightTiers(tiers: FreightTier[]): { tiers: FreightTier[]; duplicated: number | null } {
  const sorted = tiers
    .map((tier) => ({ pieces: Number(tier.pieces), price: Math.round(Number(tier.price) * 100) / 100 }))
    .sort((a, b) => a.pieces - b.pieces);
  const repeated = sorted.find((tier, index) => index > 0 && sorted[index - 1].pieces === tier.pieces);
  return { tiers: sorted, duplicated: repeated?.pieces ?? null };
}
