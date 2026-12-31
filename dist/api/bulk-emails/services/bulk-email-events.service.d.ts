import { DataSource } from 'typeorm';
import type { PageQueryDto } from '../dto/bulk-emails.dto';
interface ResendEvent {
    type?: string;
    data?: {
        tags?: Record<string, string> | Array<{
            name: string;
            value: string;
        }>;
        bounce?: {
            type?: string;
            message?: string;
        };
        failed?: {
            reason?: string;
        };
    };
}
export declare class BulkEmailEventsService {
    private readonly db;
    constructor(db: DataSource);
    handle(tenantId: string, event: ResendEvent): Promise<void>;
    unsubscribeInfo(id: string): Promise<{
        suppressed: boolean;
        company: string;
        color: string;
        id: string;
        tenant_id: string;
        campaign_id: string;
        email: string;
    } | null>;
    unsubscribe(id: string): Promise<void>;
    resubscribe(id: string): Promise<void>;
    listSuppressions(tenantId: string, query: PageQueryDto): Promise<{
        data: any;
        total: number;
        page: number;
        limit: number;
    }>;
    addSuppressions(tenantId: string, emails: string[]): Promise<{
        added: number;
    }>;
    removeSuppression(tenantId: string, id: string): Promise<void>;
    private suppress;
    private recipient;
}
export {};
