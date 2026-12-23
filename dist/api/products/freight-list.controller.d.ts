import { AssignFreightListDto, SaveFreightListDto } from './dto/freight-list.dto';
import { FreightListService } from './freight-list.service';
export declare class FreightListController {
    private readonly service;
    constructor(service: FreightListService);
    findAll(req: any): Promise<{
        products: {
            id: string;
            sku: string;
            name: string;
        }[];
        id: string;
        tenant_id: string;
        name: string;
        tiers: import("../../entities/products/freight-list.entity").FreightTier[];
        is_active: boolean;
        created_at: Date;
        updated_at: Date;
    }[]>;
    posConfig(req: any): Promise<{
        service: null;
        lists: never[];
    } | {
        service: Record<"name" | "sku" | "product_id" | "product_uom_id" | "uom_id" | "uom_name", string>;
        lists: {
            id: string;
            name: string;
            tiers: import("../../entities/products/freight-list.entity").FreightTier[];
            product_ids: string[];
        }[];
    }>;
    create(dto: SaveFreightListDto, req: any): Promise<import("../../entities/products").FreightList>;
    assign(dto: AssignFreightListDto, req: any): Promise<{
        updated: number;
    }>;
    update(id: string, dto: SaveFreightListDto, req: any): Promise<import("../../entities/products").FreightList>;
    remove(id: string, req: any): Promise<{
        id: string;
    }>;
}
