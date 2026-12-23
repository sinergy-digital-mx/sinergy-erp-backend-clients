import { EntityManager } from 'typeorm';
import { SalesOrder } from '../../entities/sales-orders/sales-order.entity';
import { SalesOrderDetail } from '../../entities/sales-orders/sales-order-detail.entity';
import { ControlDeskJob } from '../../entities/control-desk/control-desk-job.entity';
import { ControlDeskJobStatus, ControlDeskTaskStatus } from '../../entities/control-desk/control-desk.constants';
export declare const DESK_CHANGE_NOTE_PREFIX = "Cambi\u00F3 la orden: ";
export interface DeskChangeContext {
    job: ControlDeskJob;
    touched: Set<string>;
    warehouseByDetail: Map<string, string>;
}
export declare class ControlDeskLifecycleService {
    private readonly logger;
    findActiveJob(manager: EntityManager, tenantId: string, salesOrderId: string): Promise<ControlDeskJob | null>;
    assertJobEditable(job: ControlDeskJob | null): void;
    syncJobForSalesOrder(manager: EntityManager, params: {
        tenantId: string;
        userId: string;
        salesOrder: SalesOrder;
        details: SalesOrderDetail[];
        requiresSelection: boolean;
    }): Promise<ControlDeskJob | null>;
    dropJob(manager: EntityManager, tenantId: string, salesOrderId: string): Promise<void>;
    detachDetails(manager: EntityManager, tenantId: string, salesOrderId: string, detailIds: string[]): Promise<DeskChangeContext | null>;
    attachDetails(manager: EntityManager, context: DeskChangeContext, params: {
        tenantId: string;
        userId: string;
        billingBranchId: string;
        details: SalesOrderDetail[];
        note: string;
    }): Promise<{
        warehouseIds: string[];
    }>;
    private splitDetailByHeld;
    cancelJobForSalesOrder(manager: EntityManager, tenantId: string, salesOrderId: string, userId: string): Promise<void>;
    cancelJob(manager: EntityManager, job: ControlDeskJob, userId: string): Promise<void>;
    deriveJobStatus(tasks: Array<{
        status: ControlDeskTaskStatus;
    }>, hasPosition?: boolean): {
        status: ControlDeskJobStatus;
        hasShortage: boolean;
    };
    refreshJobProgress(manager: EntityManager, jobId: string, userId?: string, preserveAssembly?: boolean): Promise<ControlDeskJob>;
    private createJob;
    private splitDetailByStock;
    private firstWarehouseOfBranch;
}
