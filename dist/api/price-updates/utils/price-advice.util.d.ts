import { CostRule } from './price-rule.util';
export type CostTrend = 'up' | 'down' | 'stable' | 'unknown';
export type MarginBasis = 'requested' | 'product' | 'list' | 'previous_cost' | 'target' | 'current';
export interface CostTrendView {
    trend: CostTrend;
    change_pct: number | null;
    streak: number;
}
export declare function costTrend(costs: number[]): CostTrendView;
export declare function unitCost(cost: number, rule: CostRule, uomFactor: number, baseFactor: number): number;
export declare const marginOver: (price: number, cost: number | null) => number | null;
export declare const isCostUnitSuspect: (price: number | null, cost: number | null) => boolean;
export interface PriceAdviceInput {
    cost: number;
    previous_cost: number | null;
    current_price: number | null;
    requested_margin?: number | null;
    product_margin?: number | null;
    list_margin?: number | null;
    target_margin?: number | null;
    rule: CostRule;
    uom_factor: number;
    base_factor: number;
    trend: CostTrendView;
}
export interface PriceAdvice {
    price: number;
    margin_percent: number;
    basis: MarginBasis;
    if_keeps_rising: number | null;
}
export declare function advisePrice(input: PriceAdviceInput): PriceAdvice | null;
