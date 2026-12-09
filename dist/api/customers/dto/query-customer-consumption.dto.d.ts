export declare const CONSUMPTION_PERIOD_WEEKS: readonly [8, 12, 26];
export type ConsumptionPeriodWeeks = (typeof CONSUMPTION_PERIOD_WEEKS)[number];
export declare class QueryCustomerConsumptionDto {
    weeks?: ConsumptionPeriodWeeks;
}
