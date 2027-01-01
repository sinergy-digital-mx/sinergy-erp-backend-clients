import { ImportMadereriaInventoryDto } from './dto/import-inventory.dto';
import { ResetOrganizationDto } from './dto/reset-organization.dto';
import { MadereriaInventoryImportService } from './madereria-inventory-import.service';
import { OrganizationResetService } from './organization-reset.service';
type AuthRequest = {
    user: {
        tenantId?: string;
        tenant_id?: string;
        id: string;
    };
};
export declare class MadereriaInventoryImportController {
    private readonly service;
    private readonly organizationReset;
    constructor(service: MadereriaInventoryImportService, organizationReset: OrganizationResetService);
    startImport(file: Express.Multer.File, dto: ImportMadereriaInventoryDto, req: {
        user: {
            tenantId?: string;
            tenant_id?: string;
            id: string;
        };
    }): Promise<import("./import-job.store").ImportInventoryJob>;
    getJob(jobId: string, req: {
        user: {
            tenantId?: string;
            tenant_id?: string;
        };
    }): import("./import-job.store").ImportInventoryJob;
    getWarehouseStock(warehouseId: string, req: AuthRequest): Promise<{
        batches: number;
        products: number;
    }>;
    previewReset(req: AuthRequest): Promise<{
        can_reset: boolean;
        counts: {
            group: import("./organization-reset.plan").ResetGroup;
            table: string;
            total: number;
        }[];
        real_invoices: number;
        locked_reason: string | null;
        state: import("./organization-reset.service").OrganizationResetState;
    }>;
    getResetStatus(req: AuthRequest): import("./organization-reset.service").OrganizationResetState;
    startReset(dto: ResetOrganizationDto, req: AuthRequest): Promise<import("./organization-reset.service").OrganizationResetState>;
    private organizationId;
}
export {};
