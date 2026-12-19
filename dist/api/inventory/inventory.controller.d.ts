import { InventoryService } from './inventory.service';
import { InventoryBranchReportService } from './services/inventory-branch-report.service';
import { BatchFilterDto } from './dto/batch-filter.dto';
import { BatchListResponseDto } from './dto/batch-list-response.dto';
import { BatchDetailResponseDto } from './dto/batch-detail-response.dto';
import { InventoryBatchMovementListResponseDto } from './dto/inventory-batch-movement.dto';
import { UpdateInventoryBatchDto } from './dto/update-inventory-batch.dto';
import { InventorySummaryFilterDto } from './dto/inventory-summary-filter.dto';
import { InventorySummaryResponseDto } from './dto/inventory-summary-response.dto';
import { PosSessionInventorySummaryResponseDto } from './dto/pos-session-inventory-summary-response.dto';
import { PosBranchStockResponseDto } from './dto/pos-branch-stock-response.dto';
import { BranchReportProductSearchResponseDto, BranchReportSettingsResponseDto, BranchStockReportResponseDto, QueryBranchReportDto, QueryBranchReportProductsDto, UpdateBranchReportSettingsDto } from './dto/branch-stock-report.dto';
import { InventoryLocationTreeResponseDto } from './dto/inventory-location-tree-response.dto';
import { InventoryStatsFilterDto } from './dto/inventory-stats-filter.dto';
import { InventoryStatsResponseDto } from './dto/inventory-stats-response.dto';
import { ProductMarginResponseDto } from './dto/inventory-margin.dto';
import { InventoryExportService } from './services/inventory-export.service';
import { InventoryStockFlowService } from './services/inventory-stock-flow.service';
import { QueryInventoryBatchExportDto, QueryInventorySummaryExportDto } from './dto/query-inventory-export.dto';
import { QueryStockFlowDto } from './dto/query-stock-flow.dto';
import { StockFlowResponseDto } from './dto/stock-flow-response.dto';
export declare class InventoryController {
    private readonly inventoryService;
    private readonly exportService;
    private readonly stockFlowService;
    private readonly branchReportService;
    constructor(inventoryService: InventoryService, exportService: InventoryExportService, stockFlowService: InventoryStockFlowService, branchReportService: InventoryBranchReportService);
    getStockFlow(filters: QueryStockFlowDto, req: any): Promise<StockFlowResponseDto>;
    exportStockFlowExcel(filters: QueryStockFlowDto, req: any, res: any): Promise<void>;
    exportBatchesExcel(filters: QueryInventoryBatchExportDto, req: any, res: any): Promise<void>;
    exportSummaryExcel(filters: QueryInventorySummaryExportDto, req: any, res: any): Promise<void>;
    getLocations(req: any): Promise<InventoryLocationTreeResponseDto>;
    getStats(filters: InventoryStatsFilterDto, req: any): Promise<InventoryStatsResponseDto>;
    findAll(filters: BatchFilterDto, req: any): Promise<BatchListResponseDto>;
    getInventorySummary(filters: InventorySummaryFilterDto, req: any): Promise<InventorySummaryResponseDto>;
    getProductMargin(productId: string, req: any): Promise<ProductMarginResponseDto>;
    searchBranchReportProducts(query: QueryBranchReportProductsDto, req: any): Promise<BranchReportProductSearchResponseDto>;
    getBranchReportSettings(req: any): Promise<BranchReportSettingsResponseDto>;
    updateBranchReportSettings(body: UpdateBranchReportSettingsDto, req: any): Promise<BranchReportSettingsResponseDto>;
    getBranchStockReport(query: QueryBranchReportDto, req: any): Promise<BranchStockReportResponseDto>;
    getPosBranchStock(search: string, req: any): Promise<PosBranchStockResponseDto>;
    getPosCategories(req: any, branchId?: string): Promise<{
        data: {
            id: string;
            name: string;
            products: number;
        }[];
    }>;
    getPosTerminalInventorySummary(filters: InventorySummaryFilterDto, req: any): Promise<PosSessionInventorySummaryResponseDto>;
    findByPurchaseOrder(poId: string, filters: BatchFilterDto, req: any): Promise<BatchListResponseDto>;
    listBatchHolds(id: string, req: any): Promise<{
        data: {
            sales_order_id: string;
            order_number: string | null;
            general_status: string;
            expected_delivery_date: {} | null;
            customer_name: string | null;
            quantity: number;
        }[];
        held: number;
        available: number;
        physical: number;
    }>;
    listBatchMovements(id: string, req: any): Promise<InventoryBatchMovementListResponseDto>;
    findOne(id: string, req: any): Promise<BatchDetailResponseDto>;
    updateBatch(id: string, dto: UpdateInventoryBatchDto, req: any): Promise<BatchDetailResponseDto>;
    private presentBatch;
}
