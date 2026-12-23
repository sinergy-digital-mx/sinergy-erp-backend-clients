import { DataSource } from 'typeorm';
import { QueryPurchaseCostsDto, SavePurchaseCostDto } from '../dto/purchase-cost.dto';
import { SourceOperation } from '../utils/price-rule.util';
import { PriceListVersionsService } from './price-list-versions.service';
import { PriceRuleService } from './price-rule.service';
import { PriceUpdateDataService } from './price-update-data.service';
export interface PurchaseCostRow {
    id: string;
    code: string;
    name: string;
    unit: string;
    cost_unit: string | null;
    cost_divisor: number;
    cost: number | null;
    previous_cost: number | null;
    note: string | null;
    updated_at: Date | null;
    updated_by_name: string | null;
    dependents: Array<{
        id: string;
        name: string;
        code: string;
        unit: string;
        operation: SourceOperation;
        value: number;
    }>;
}
export declare class PurchaseCostService {
    private readonly dataSource;
    private readonly data;
    private readonly rules;
    private readonly versions;
    constructor(dataSource: DataSource, data: PriceUpdateDataService, rules: PriceRuleService, versions: PriceListVersionsService);
    list(tenantId: string, query: QueryPurchaseCostsDto): Promise<{
        data: PurchaseCostRow[];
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
    history(tenantId: string, productId: string): Promise<{
        cost: number;
        note: string | null;
        created_at: Date;
        created_by_name: string | null;
    }[]>;
    save(tenantId: string, userId: string | null, productId: string, dto: SavePurchaseCostDto): Promise<PurchaseCostRow>;
    private hydrate;
}
