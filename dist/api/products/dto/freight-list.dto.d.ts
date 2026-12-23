export declare class FreightTierDto {
    pieces: number;
    price: number;
}
export declare class SaveFreightListDto {
    name: string;
    tiers: FreightTierDto[];
    is_active?: boolean;
}
export declare class AssignFreightListDto {
    product_ids: string[];
    freight_list_id: string | null;
}
