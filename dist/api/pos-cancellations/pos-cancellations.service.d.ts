import { DataSource, Repository } from 'typeorm';
import { PosCancellationRequest } from '../../entities/pos/pos-cancellation-request.entity';
import { PosSettingsService } from '../pos-configuration/services/pos-settings.service';
import { JwtPermissionUser } from '../rbac/utils/jwt-permission.util';
export interface CancellationUser extends JwtPermissionUser {
    id: string;
    tenant_id: string;
}
export interface CancellationTarget {
    sales_order_id?: string | null;
    quotation_id?: string | null;
}
export declare class PosCancellationsService {
    private readonly repo;
    private readonly settings;
    private readonly dataSource;
    constructor(repo: Repository<PosCancellationRequest>, settings: PosSettingsService, dataSource: DataSource);
    canAuthorize(user: CancellationUser): boolean;
    assertCanCancel(user: CancellationUser): Promise<void>;
    policy(user: CancellationUser, target: CancellationTarget): Promise<{
        approval_required: boolean;
        can_cancel: boolean;
        pending: {
            kind: "advance" | "sale";
            amount: number;
            collected: boolean;
        };
    }>;
    request(user: CancellationUser, target: CancellationTarget, reason?: string): Promise<{
        kind: "advance" | "sale";
        amount: number;
        collected: boolean;
    }>;
    findPending(tenantId: string, id: string): Promise<PosCancellationRequest>;
    reject(user: CancellationUser, id: string, note?: string): Promise<{
        id: string;
        folio: string | null;
        status: "rejected";
    }>;
    recordCancelled(user: CancellationUser, target: CancellationTarget): Promise<void>;
    list(tenantId: string, filter: {
        branchId?: string;
        target?: CancellationTarget;
    }): Promise<{
        kind: "advance" | "sale";
        amount: number;
        collected: boolean;
    }[]>;
    private isRequired;
    private targetKey;
    private snapshot;
    private openShiftId;
}
