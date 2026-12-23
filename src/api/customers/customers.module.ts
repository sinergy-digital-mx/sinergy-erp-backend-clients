// src/customers/customers.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomersController } from './customers.controller';
import { CustomersService } from './customers.service';
import { CustomersExportService } from './services/customers-export.service';
import { CustomerGroupsController } from './customer-groups.controller';
import { CustomerGroupsService } from './customer-groups.service';
import { CustomerActivitiesController } from './customer-activities.controller';
import { CustomerActivitiesService } from './customer-activities.service';
import { CustomerDocumentsController, DocumentTypesController } from './customer-documents.controller';
import { CustomerDocumentsService } from './customer-documents.service';
import { CustomerStatus } from '../../entities/customers/customer-status.entity';
import { Customer } from '../../entities/customers/customer.entity';
import { CustomerCredit } from '../../entities/customers/customer-credit.entity';
import { CustomerPriceList } from '../../entities/customers/customer-price-list.entity';
import { PriceList } from '../../entities/products/price-list.entity';
import { CustomerAssignmentChange } from '../../entities/customers/customer-assignment-change.entity';
import { CustomerGroup } from '../../entities/customers/customer-group.entity';
import { CustomerActivity } from '../../entities/customers/customer-activity.entity';
import { CustomerDocument } from '../../entities/customers/customer-document.entity';
import { DocumentType } from '../../entities/customers/document-type.entity';
import { Warehouse } from '../../entities/warehouse/warehouse.entity';
import { BillingBranch } from '../../entities/billing/billing-branch.entity';
import { FiscalConfiguration } from '../../entities/billing/fiscal-configuration.entity';
import { User } from '../../entities/users/user.entity';
import { CustomerAddress } from '../../entities/customers/customer-address.entity';
import { SalesOrder } from '../../entities/sales-orders/sales-order.entity';
import { SalesOrderDetail } from '../../entities/sales-orders/sales-order-detail.entity';
import { SalesOrderPayment } from '../../entities/sales-orders/sales-order-payment.entity';
import { ElectronicInvoice } from '../../entities/electronic-invoicing/electronic-invoice.entity';
import { Quotation } from '../../entities/quotations/quotation.entity';
import { AdvanceShiftPayment } from '../../entities/pos/advance-shift-payment.entity';
import { Product } from '../../entities/products/product.entity';
import { S3Service } from '../../common/services/s3.service';
import { RBACModule } from '../rbac/rbac.module';
import { CustomerProductInsightsService } from './services/customer-product-insights.service';
import { CustomerConsumptionService } from './services/customer-consumption.service';
import { ProductUoM } from '../../entities/products/product-uom.entity';
import { CustomerCreditService } from './services/customer-credit.service';
import { CustomerPriceListService } from './services/customer-price-list.service';
import { CustomerAssignmentService } from './services/customer-assignment.service';
import { CustomerListSettingsService } from './services/customer-list-settings.service';
import { CustomerProduct } from '../../entities/customers/customer-product.entity';
import { CustomerProductService } from './services/customer-product.service';
import { CustomerListSettings } from '../../entities/customers/customer-list-settings.entity';
import { ExchangeRateModule } from '../exchange-rate/exchange-rate.module';
import { LogisticsRoutesModule } from '../logistics-routes/logistics-routes.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            Customer,
            CustomerCredit,
            CustomerPriceList,
            PriceList,
            CustomerAssignmentChange,
            CustomerStatus,
            CustomerGroup,
            CustomerActivity,
            CustomerDocument,
            DocumentType,
            Warehouse,
            BillingBranch,
            FiscalConfiguration,
            User,
            CustomerAddress,
            SalesOrder,
            SalesOrderDetail,
            SalesOrderPayment,
            ElectronicInvoice,
            Quotation,
            AdvanceShiftPayment,
            Product,
            CustomerListSettings,
            CustomerProduct,
            ProductUoM,
        ]),
        RBACModule,
        ExchangeRateModule,
        LogisticsRoutesModule,
    ],
    providers: [
        CustomersService,
        CustomersExportService,
        CustomerGroupsService,
        CustomerActivitiesService,
        CustomerDocumentsService,
        CustomerProductInsightsService,
        CustomerConsumptionService,
        CustomerCreditService,
        CustomerPriceListService,
        CustomerProductService,
        CustomerAssignmentService,
        CustomerListSettingsService,
        S3Service,
    ],
    controllers: [
        CustomersController,
        CustomerGroupsController,
        CustomerActivitiesController,
        CustomerDocumentsController,
        DocumentTypesController,
    ],
    exports: [CustomerProductService, CustomersService, CustomerCreditService, CustomerGroupsService, CustomerAssignmentService],
})
export class CustomersModule { }
