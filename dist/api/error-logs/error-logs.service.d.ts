import { DataSource } from 'typeorm';
export interface ErrorLogInput {
    tenantId: string;
    userId?: string | null;
    method: string;
    path: string;
    route?: string | null;
    statusCode: number;
    errorName?: string | null;
    message: string;
    stack?: string | null;
}
export interface ErrorLogQuery {
    page?: number;
    limit?: number;
    search?: string;
    from?: string;
    to?: string;
    route?: string;
}
export declare class ErrorLogsService {
    private readonly dataSource;
    private readonly logger;
    constructor(dataSource: DataSource);
    record(input: ErrorLogInput): void;
    list(tenantId: string, query: ErrorLogQuery): Promise<{
        data: any;
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
    }>;
    stats(tenantId: string): Promise<{
        today: number;
        last_7_days: number;
        total: number;
        users_7_days: number;
        top_routes: any;
    }>;
}
