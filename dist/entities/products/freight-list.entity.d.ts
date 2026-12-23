export interface FreightTier {
    pieces: number;
    price: number;
}
export declare class FreightList {
    id: string;
    tenant_id: string;
    name: string;
    tiers: FreightTier[];
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
}
