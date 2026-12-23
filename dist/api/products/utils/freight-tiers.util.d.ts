import { FreightTier } from '../../../entities/products/freight-list.entity';
export declare function normalizeFreightTiers(tiers: FreightTier[]): {
    tiers: FreightTier[];
    duplicated: number | null;
};
