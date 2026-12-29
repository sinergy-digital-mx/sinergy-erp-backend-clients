import { DataSource } from 'typeorm';
import { CostTrendView, PriceAdvice } from '../utils/price-advice.util';
import { PriceRuleService, ProductPriceRule } from './price-rule.service';
import { PriceListView, PriceUpdateDataService, ProductUomView, PurchaseCost } from './price-update-data.service';
export interface AgentPriceCell {
    list: PriceListView;
    uom: ProductUomView;
    price: number | null;
    draft_price: number | null;
    unit_cost: number | null;
    margin: number | null;
    advice: PriceAdvice | null;
    cost_suspect: boolean;
}
export interface AgentProduct {
    id: string;
    code: string;
    name: string;
    rule: ProductPriceRule | null;
    uoms: ProductUomView[];
    cost_product_id: string;
    cost: {
        amount: number;
        source: 'compras' | 'orden_recibida';
        at: Date | string;
        note: string | null;
    } | null;
    previous_cost: number | null;
    trend: CostTrendView;
    purchases: PurchaseCost[];
    cells: AgentPriceCell[];
}
export interface AgentVersion {
    id: string;
    name: string;
    status: string;
    editable_list_ids: string[];
    price_list_ids: string[];
}
export declare class PriceAgentDataService {
    private readonly dataSource;
    private readonly data;
    private readonly rules;
    constructor(dataSource: DataSource, data: PriceUpdateDataService, rules: PriceRuleService);
    search(tenantId: string, search: string, limit?: number): Promise<Array<{
        id: string;
        code: string;
        name: string;
    }>>;
    versions(tenantId: string): Promise<{
        draft: AgentVersion | null;
        published: AgentVersion | null;
    }>;
    publishPreview(versionId: string): Promise<{
        signature: string;
        big_changes: number;
    }>;
    load(tenantId: string, productIds: string[] | null, options?: {
        margin?: number | null;
    }): Promise<AgentProduct[]>;
}
