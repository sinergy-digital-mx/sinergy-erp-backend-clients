export declare class SyncProductUoMItemDto {
    id?: string | null;
    uom_catalog_id: string;
    factor: number;
    is_base: boolean;
    parent_uom_id?: string | null;
}
export declare class SyncProductUoMsDto {
    uoms: SyncProductUoMItemDto[];
}
