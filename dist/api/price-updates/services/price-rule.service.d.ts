import { DataSource, EntityManager } from 'typeorm';
import { CostRule, SourceOperation } from '../utils/price-rule.util';
import { PriceListView, PriceUpdateDataService, ProductUomView } from './price-update-data.service';
export interface ProductPriceRule extends CostRule {
    product_id: string;
    cost_unit: string | null;
    margins: Record<string, number>;
    mirrors: Record<string, string>;
    source: {
        product_id: string;
        name: string;
        code: string;
        operation: SourceOperation;
        value: number;
    } | null;
}
export interface RuleChanges {
    cost_unit?: string | null;
    cost_divisor?: number;
    source_value?: number;
    margins?: Array<{
        price_list_id: string;
        margin_percent: number | null;
    }>;
}
export interface PriceWrite {
    product_id: string;
    price_list_id: string;
    product_uom_id: string;
    price: number;
}
type Queryable = DataSource | EntityManager;
export declare class PriceRuleService {
    private readonly dataSource;
    private readonly data;
    constructor(dataSource: DataSource, data: PriceUpdateDataService);
    load(tenantId: string, filter?: {
        productIds?: string[];
        sourceIds?: string[];
    }, db?: Queryable): Promise<Map<string, ProductPriceRule>>;
    save(manager: EntityManager, tenantId: string, productId: string, current: ProductPriceRule | null, changes: RuleChanges): Promise<ProductPriceRule>;
    marginWrites(productId: string, cost: number, rule: ProductPriceRule | null, lists: PriceListView[], uoms: ProductUomView[]): PriceWrite[];
    withMirrors(writes: PriceWrite[], rule: ProductPriceRule | null, allowed: ReadonlySet<string>, fixed?: ReadonlySet<string>): PriceWrite[];
    cascade(manager: EntityManager, tenantId: string, versionId: string, allowed: ReadonlySet<string>, seedWrites: PriceWrite[], seedCosts: Map<string, number>): Promise<{
        writes: PriceWrite[];
        costs: Map<string, number>;
    }>;
}
export declare function writeKey(write: Pick<PriceWrite, 'product_id' | 'price_list_id' | 'product_uom_id'>): string;
export declare function largestUom(uoms: ProductUomView[]): ProductUomView | null;
export {};
