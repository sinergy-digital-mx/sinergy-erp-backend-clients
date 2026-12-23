import { Repository } from 'typeorm';
import { FreightList } from '../../entities/products/freight-list.entity';
import { Product } from '../../entities/products/product.entity';
import { AssignFreightListDto, SaveFreightListDto } from './dto/freight-list.dto';
export declare const FREIGHT_SERVICE_SKU = "FLETE";
export declare const FREIGHT_SAT_KEY = "78101801";
export declare class FreightListService {
    private readonly listRepo;
    private readonly productRepo;
    constructor(listRepo: Repository<FreightList>, productRepo: Repository<Product>);
    private enabled;
    private assertEnabled;
    findAll(tenantId: string): Promise<{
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
    posConfig(tenantId: string): Promise<{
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
    create(dto: SaveFreightListDto, tenantId: string): Promise<FreightList>;
    update(id: string, dto: SaveFreightListDto, tenantId: string): Promise<FreightList>;
    remove(id: string, tenantId: string): Promise<{
        id: string;
    }>;
    assign(dto: AssignFreightListDto, tenantId: string): Promise<{
        updated: number;
    }>;
    private findOne;
    private validate;
    private ensureFreightService;
    private readFreightService;
}
