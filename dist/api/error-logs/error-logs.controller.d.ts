import { ErrorLogsService } from './error-logs.service';
export declare class ErrorLogsController {
    private readonly errorLogs;
    constructor(errorLogs: ErrorLogsService);
    list(req: any, page?: string, limit?: string, search?: string, from?: string, to?: string, route?: string): Promise<{
        data: any;
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
    }>;
    stats(req: any): Promise<{
        today: number;
        last_7_days: number;
        total: number;
        users_7_days: number;
        top_routes: any;
    }>;
    private assertAccess;
}
