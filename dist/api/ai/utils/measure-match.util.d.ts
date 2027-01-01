interface MeasuredProduct {
    name: string;
    sku?: string | null;
    external_sku?: string | null;
}
export declare const UNCONFIRMED_MEASURE_MAX = 0.74;
export declare function measures(text: string): string[];
export declare function compareMeasures(ref: string, name: string): {
    status: 'same' | 'different' | 'none';
    shared: number;
};
export declare function measuredScore(ref: string, product: MeasuredProduct): number;
export {};
