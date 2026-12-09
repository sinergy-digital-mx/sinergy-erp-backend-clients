type QueryFn = (sql: string, params: unknown[]) => Promise<Array<Record<string, unknown>>>;
export declare function shippingDayKey(value: Date | string): string;
export declare function shippingFolioPrefix(value: Date | string): string;
export declare function shippingFolio(value: Date | string, sequence: number): string;
export declare function nextShippingFolio(query: QueryFn, tenantId: string, value: Date | string): Promise<string>;
export {};
