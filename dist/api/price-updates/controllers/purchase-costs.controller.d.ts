import { QueryPurchaseCostsDto, SavePurchaseCostDto } from '../dto/purchase-cost.dto';
import { PurchaseCostService } from '../services/purchase-cost.service';
type AuthRequest = {
    user: {
        tenant_id: string;
        id?: string;
    };
};
export declare class PurchaseCostsController {
    private readonly costs;
    constructor(costs: PurchaseCostService);
    list(query: QueryPurchaseCostsDto, req: AuthRequest): Promise<{
        data: import("../services/purchase-cost.service").PurchaseCostRow[];
        meta: {
            page: number;
            limit: number;
            total: number;
        };
        stats: {
            products: number;
            recent: number;
            up: number;
            down: number;
            missing: number;
        };
        draft_name: string;
    }>;
    history(productId: string, req: AuthRequest): Promise<{
        cost: number;
        note: string | null;
        created_at: Date;
        created_by_name: string | null;
    }[]>;
    save(productId: string, dto: SavePurchaseCostDto, req: AuthRequest): Promise<import("../services/purchase-cost.service").PurchaseCostRow>;
}
export {};
