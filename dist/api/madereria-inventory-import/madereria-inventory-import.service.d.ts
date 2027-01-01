import { DataSource, Repository } from 'typeorm';
import { FiscalConfiguration } from '../../entities/billing/fiscal-configuration.entity';
import { BillingBranch } from '../../entities/billing/billing-branch.entity';
import { Warehouse } from '../../entities/warehouse/warehouse.entity';
import { InventoryStockLedgerService } from '../inventory/services/inventory-stock-ledger.service';
import { BatchNumberGeneratorService } from '../purchase-orders/services/batch-number-generator.service';
import { ImportInventoryJob, ImportInventoryJobResult } from './import-job.store';
import { OrganizationResetService } from './organization-reset.service';
export type ImportInventoryResult = ImportInventoryJobResult;
export declare class MadereriaInventoryImportService {
    private readonly dataSource;
    private readonly fiscalRepository;
    private readonly branchRepository;
    private readonly warehouseRepository;
    private readonly batchNumberGenerator;
    private readonly stockLedger;
    private readonly organizationReset;
    private readonly logger;
    constructor(dataSource: DataSource, fiscalRepository: Repository<FiscalConfiguration>, branchRepository: Repository<BillingBranch>, warehouseRepository: Repository<Warehouse>, batchNumberGenerator: BatchNumberGeneratorService, stockLedger: InventoryStockLedgerService, organizationReset: OrganizationResetService);
    assertOrganization(organizationId: string): void;
    startImportJob(params: {
        organizationId: string;
        userId: string;
        fiscalConfigurationId: string;
        billingBranchId: string;
        warehouseId: string;
        file: Express.Multer.File;
    }): Promise<ImportInventoryJob>;
    getJobStatus(jobId: string, organizationId: string): ImportInventoryJob;
    getWarehouseStock(warehouseId: string, organizationId: string): Promise<{
        batches: number;
        products: number;
    }>;
    importFile(params: {
        organizationId: string;
        userId: string;
        fiscalConfigurationId: string;
        billingBranchId: string;
        warehouseId: string;
        file: Express.Multer.File;
    }): Promise<ImportInventoryResult>;
    private runImportJob;
    private executeImport;
    private emptyResult;
    private addRowResult;
    private assertExcelFile;
    private assertWarehouseContext;
    private importRow;
    private findProduct;
    private createProduct;
    private ensureProductUom;
    private ensurePriceIfMissing;
    private upsertImportCost;
    private ensureImportVendor;
    private ensurePriceList;
    private resolveRowUomId;
    private ensureUomCatalog;
    private calculateTotals;
}
