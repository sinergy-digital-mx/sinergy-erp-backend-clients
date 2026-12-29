import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryBatch } from '../../entities/purchase-orders/inventory-batch.entity';
import { InventoryBranchReportSetting } from '../../entities/inventory/inventory-branch-report-setting.entity';
import { Product } from '../../entities/products/product.entity';
import { InventoryTransfer } from '../../entities/inventory/inventory-transfer.entity';
import { InventoryTransferLine } from '../../entities/inventory/inventory-transfer-line.entity';
import { ShippingInventoryTransfer } from '../../entities/logistics/shipping-inventory-transfer.entity';
import { InventoryAudit } from '../../entities/inventory/inventory-audit.entity';
import { InventoryAuditLine } from '../../entities/inventory/inventory-audit-line.entity';
import { InventoryAdjustment } from '../../entities/inventory/inventory-adjustment.entity';
import { InventoryAdjustmentLine } from '../../entities/inventory/inventory-adjustment-line.entity';
import { SalesOrderBatchAllocation } from '../../entities/sales-orders/sales-order-batch-allocation.entity';
import { ProductPrice } from '../../entities/products/product-price.entity';
import { ProductDiscount } from '../../entities/products/product-discount.entity';
import { ProductUoM } from '../../entities/products/product-uom.entity';
import { ProductVendorCost } from '../../entities/products/product-vendor-cost.entity';
import { User } from '../../entities/users/user.entity';
import { UserBillingBranch } from '../../entities/users/user-billing-branch.entity';
import { Warehouse } from '../../entities/warehouse/warehouse.entity';
import { FiscalConfiguration } from '../../entities/billing/fiscal-configuration.entity';
import { BillingBranch } from '../../entities/billing/billing-branch.entity';
import { UoMCatalog } from '../../entities/uom-catalog/uom-catalog.entity';
import { S3Service } from '../../common/services/s3.service';
import { InventoryService } from './inventory.service';
import { InventoryBranchReportService } from './services/inventory-branch-report.service';
import { InventoryController } from './inventory.controller';
import { InventoryTransferController } from './inventory-transfer.controller';
import { InventoryAuditController } from './inventory-audit.controller';
import { InventoryAdjustmentController } from './inventory-adjustment.controller';
import { InventoryAdjustmentService } from './services/inventory-adjustment.service';
import { WarehouseRemovalController } from './warehouse-removal.controller';
import { WarehouseRemovalService } from './services/warehouse-removal.service';
import { InventoryTransferService } from './services/inventory-transfer.service';
import { InventoryTransferFolioService } from './services/inventory-transfer-folio.service';
import { InventoryTransferPdfService } from './services/inventory-transfer-pdf.service';
import { InventoryExportService } from './services/inventory-export.service';
import { InventoryAuditFolioService } from './services/inventory-audit-folio.service';
import { InventoryAuditService } from './services/inventory-audit.service';
import { InventoryBatchMovementsService } from './services/inventory-batch-movements.service';
import { InventoryStockFlowService } from './services/inventory-stock-flow.service';
import { InventoryStockLedgerModule } from './inventory-stock-ledger.module';
import { InventoryStockLedger } from '../../entities/inventory/inventory-stock-ledger.entity';
import { RBACModule } from '../rbac/rbac.module';
import { PurchaseOrdersModule } from '../purchase-orders/purchase-orders.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      InventoryBatch,
      InventoryBranchReportSetting,
      Product,
      InventoryTransfer,
      InventoryTransferLine,
      ShippingInventoryTransfer,
      InventoryAudit,
      InventoryAuditLine,
      InventoryAdjustment,
      InventoryAdjustmentLine,
      SalesOrderBatchAllocation,
      ProductPrice,
      ProductDiscount,
      ProductUoM,
      ProductVendorCost,
      User,
      UserBillingBranch,
      Warehouse,
      FiscalConfiguration,
      BillingBranch,
      UoMCatalog,
      InventoryStockLedger,
    ]),
    RBACModule,
    PurchaseOrdersModule,
    InventoryStockLedgerModule,
  ],
  providers: [
    InventoryService,
    InventoryBranchReportService,
    InventoryTransferService,
    WarehouseRemovalService,
    InventoryTransferFolioService,
    InventoryTransferPdfService,
    InventoryExportService,
    InventoryAuditFolioService,
    InventoryAuditService,
    InventoryAdjustmentService,
    InventoryBatchMovementsService,
    InventoryStockFlowService,
    S3Service,
  ],
  controllers: [
    InventoryController,
    InventoryTransferController,
    InventoryAuditController,
    InventoryAdjustmentController,
    WarehouseRemovalController,
  ],
  exports: [
    InventoryService,
    InventoryTransferService,
    InventoryAuditService,
    InventoryStockLedgerModule,
  ],
})
export class InventoryModule {}
