export interface AssistantChart {
    type: 'chart';
    kind: 'columns' | 'bars';
    title: string;
    subtitle: string;
    format: 'number' | 'money';
    currency: string | null;
    points: AssistantChartPoint[];
    note: string | null;
}
export interface AssistantChartPoint {
    label: string;
    value: number;
    detail?: string;
}
export type TimeBucket = 'day' | 'week' | 'month';
export declare function shortDate(date: string, withYear?: boolean): string;
export declare function rangeLabel(from: string, to: string): string;
export declare function bucketStart(date: string, bucket: TimeBucket): string;
export declare function fitBucket(from: string, to: string, bucket: TimeBucket): TimeBucket;
export declare function timePoints(rows: Array<{
    day: string;
    value: number;
}>, from: string, to: string, bucket: TimeBucket): AssistantChartPoint[];
export declare function topPoints(rows: Array<{
    label: string;
    value: number;
}>, limit?: number): {
    points: AssistantChartPoint[];
    hidden: number;
};
export declare function disambiguate<T extends {
    name: string;
    company: string | null;
}>(rows: T[]): Array<T & {
    label: string;
}>;
export declare function round2(value: number): number;
