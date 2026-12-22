export type PriceRounding = 'none' | 'unit' | 'cost_unit';
export type SourceOperation = 'divide' | 'multiply' | 'add';
export interface CostRule {
    cost_divisor: number;
    rounding: PriceRounding;
}
export declare const PLAIN_COST_RULE: CostRule;
export declare function commercialRound(value: number): number;
export declare function priceFromCost(cost: number, marginPercent: number, rule: CostRule, uomFactor?: number, baseFactor?: number): number;
export declare function fromSource(value: number, operation: SourceOperation, amount: number): number;
