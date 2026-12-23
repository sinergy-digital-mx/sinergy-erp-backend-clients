import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from '../../entities/products/product.entity';
import { ProductUoM } from '../../entities/products/product-uom.entity';
import { PriceList } from '../../entities/products/price-list.entity';
import { ProductPrice } from '../../entities/products/product-price.entity';
import { ProductDiscount } from '../../entities/products/product-discount.entity';
import { ProductVendorCost } from '../../entities/products/product-vendor-cost.entity';
import { Vendor } from '../../entities/vendor/vendor.entity';
import { ProductAttribute } from '../../entities/products/product-attribute.entity';
import { ProductAttributeValue } from '../../entities/products/product-attribute-value.entity';
import { ProductAttributeAssignment } from '../../entities/products/product-attribute-assignment.entity';
import { InventoryStockLedgerModule } from '../inventory/inventory-stock-ledger.module';
import { ProductDisableService } from './services/product-disable.service';
import { ProductUsageService } from './services/product-usage.service';
import { ProductDuplicateService } from './services/product-duplicate.service';
import { ProductAnalysisService } from './services/product-analysis.service';
import { PriceUpdateDataService } from '../price-updates/services/price-update-data.service';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';
import { ProductUoMController } from './product-uom.controller';
import { ProductUoMService } from './product-uom.service';
import { PriceListController } from './price-list.controller';
import { PriceListService } from './price-list.service';
import { ProductPriceController } from './product-price.controller';
import { ProductPriceService } from './product-price.service';
import { ProductDiscountController } from './product-discount.controller';
import { ProductDiscountService } from './product-discount.service';
import { ProductVendorCostController } from './product-vendor-cost.controller';
import { ProductVendorCostService } from './product-vendor-cost.service';
import { ProductAttributeController } from './product-attribute.controller';
import { ProductAttributeService } from './product-attribute.service';
import { ProductAttributeAssignmentController } from './product-attribute-assignment.controller';
import { ProductAttributeAssignmentService } from './product-attribute-assignment.service';
import { ProductsExportService } from './services/products-export.service';
import { ProductVendorImportService } from './services/product-vendor-import.service';
import { ProductVendorImportController } from './product-vendor-import.controller';
import { RBACModule } from '../rbac/rbac.module';
import { UoMCatalogModule } from '../uom-catalog/uom-catalog.module';
import { FreightList } from '../../entities/products/freight-list.entity';
import { FreightListController } from './freight-list.controller';
import { FreightListService } from './freight-list.service';
import { S3Service } from '../../common/services/s3.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Product,
      ProductUoM,
      PriceList,
      FreightList,
      ProductPrice,
      ProductDiscount,
      ProductVendorCost,
      Vendor,
      ProductAttribute,
      ProductAttributeValue,
      ProductAttributeAssignment,
    ]),
    RBACModule,
    UoMCatalogModule,
    InventoryStockLedgerModule,
  ],
  controllers: [
    // ProductAttributeController must be registered before ProductController so
    // GET /tenant/products/attributes is not captured by GET /tenant/products/:id
    ProductAttributeController,
    ProductAttributeAssignmentController,
    ProductVendorImportController,
    ProductController,
    ProductUoMController,
    PriceListController,
    FreightListController,
    ProductPriceController,
    ProductDiscountController,
    ProductVendorCostController,
  ],
  providers: [
    ProductService,
    ProductUoMService,
    PriceListService,
    FreightListService,
    ProductPriceService,
    ProductDiscountService,
    ProductVendorCostService,
    ProductAttributeService,
    ProductAttributeAssignmentService,
    ProductsExportService,
    ProductVendorImportService,
    ProductDisableService,
    ProductUsageService,
    ProductDuplicateService,
    ProductAnalysisService,
    // Consultas de costo de Actualización de precios (sin estado); se reusan en la pestaña Análisis.
    PriceUpdateDataService,
    S3Service,
  ],
  exports: [
    ProductService,
    ProductUoMService,
    PriceListService,
    ProductPriceService,
    ProductDiscountService,
    ProductVendorCostService,
    ProductAttributeService,
    ProductAttributeAssignmentService,
    ProductUsageService,
  ],
})
export class ProductsModule {}
