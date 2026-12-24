export type SqlRunner = (sql: string, params?: unknown[]) => Promise<any[]>;
export interface RelocationContext {
    tenantId: string;
    userId: string;
    source: {
        id: string;
        name: string;
    };
    destination: {
        id: string;
        name: string;
    };
}
export declare function relocateWarehouse(run: SqlRunner, ctx: RelocationContext): Promise<void>;
