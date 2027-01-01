import { DataSource } from 'typeorm';
import { S3Service } from '../../common/services/s3.service';
import { PermissionService } from '../rbac/services/permission.service';
import { ResetGroup } from './organization-reset.plan';
export type OrganizationResetState = {
    status: 'idle' | 'running' | 'completed' | 'failed';
    percent: number;
    message: string;
    deleted: Partial<Record<ResetGroup, number>> | null;
    kept_invoices: number;
    error: string | null;
    finished_at: string | null;
};
export declare class OrganizationResetService {
    private readonly dataSource;
    private readonly s3;
    private readonly permissions;
    private readonly logger;
    private state;
    constructor(dataSource: DataSource, s3: S3Service, permissions: PermissionService);
    isRunning(): boolean;
    getState(organizationId: string): OrganizationResetState;
    preview(organizationId: string, userId: string): Promise<{
        can_reset: boolean;
        counts: {
            group: ResetGroup;
            table: string;
            total: number;
        }[];
        real_invoices: number;
        locked_reason: string | null;
        state: OrganizationResetState;
    }>;
    start(params: {
        organizationId: string;
        userId: string;
        confirmation: string;
        includeQuotations: boolean;
    }): Promise<OrganizationResetState>;
    run(params: {
        organizationId: string;
        userId: string;
        includeQuotations: boolean;
    }): Promise<void>;
    private collectIds;
    private backup;
    private deleteAll;
    private lockedReason;
    private count;
    private params;
    private update;
    private assertOrganization;
}
