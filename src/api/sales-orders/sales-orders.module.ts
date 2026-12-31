import { PosCancellationsModule } from '../pos-cancellations/pos-cancellations.module';
import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  SalesOrder,
  SalesOrderDetail,
  SalesOrderBatchAllocation,
  SalesOrderDocument,
  SalesOrderDocumentType,
  SalesOrderPayment,
  SalesOrderPaymentDocument,
  SalesOrderInvoiceEmail,
  SalesOrderInvoiceEmailTemplate,
} from '../../entities/sales-orders';
import { InventoryBatch } from '../../entities/purchase-orders/inventory-batch.entity';
import { AuthModule } from '../auth/auth.module';
import { RBACModule } from '../rbac/rbac.module';
import { InventoryModule } from '../inventory/inventory.module';
import { InventoryStockLedgerModule } from '../inventory/inventory-stock-ledger.module';
import { PosShiftsModule } from '../pos-shifts/pos-shifts.module';
import { ProductsModule } from '../products/products.module';
import { GlobalDiscountsModule } from '../global-discounts/global-discounts.module';
import { S3Service } from '../../common/services/s3.service';
import { SalesOrderController } from './controllers/sales-order.controller';
import { SalesOrderService } from './services/sales-order.service';
import { ProductMovementHistoryService } from './services/product-movement-history.service';
import { RemissionService } from './services/remission.service';
import { RemissionController } from './controllers/remission.controller';
import { CreditNoteController } from './controllers/credit-note.controller';
import { CreditNoteService } from './services/credit-note.service';
import { SalesOrderConfirmationService } from './services/sales-order-confirmation.service';
import { SalesOrderChangeNoticeService } from './services/sales-order-change-notice.service';
import { SalesOrderRedeliveryService } from './services/sales-order-redelivery.service';
import { SalesOrderFolioService } from './services/sales-order-folio.service';
import { SalesOrderFulfillmentService } from './services/sales-order-fulfillment.service';
import { SalesOrderPdfService } from './services/sales-order-pdf.service';
import { SalesOrderDocumentsService } from './services/sales-order-documents.service';
import { SalesOrderPosReceiptService } from './services/sales-order-pos-receipt.service';
import { SalesOrderExportService } from './services/sales-order-export.service';
import { SalesOrderProductsPickerService } from './services/sales-order-products-picker.service';
import { PosSaleCollection } from '../../entities/pos/pos-sale-collection.entity';
import { BillingBranch } from '../../entities/billing/billing-branch.entity';
import { Warehouse } from '../../entities/warehouse/warehouse.entity';
import { User } from '../../entities/users/user.entity';
import { Customer } from '../../entities/customers/customer.entity';
import { ElectronicInvoice } from '../../entities/electronic-invoicing';
import { ServiceSubscriptionPeriod } from '../../entities/service-subscriptions/service-subscription-period.entity';
import { SalesOrderCreationSettings } from '../../entities/sales-orders/sales-order-creation-settings.entity';
import { SalesOrderCreationSettingsService } from './services/sales-order-creation-settings.service';
import { ElectronicInvoicingModule } from '../electronic-invoicing/electronic-invoicing.module';
import { PaymentComplementService } from './services/payment-complement.service';
import { SalesOrderInvoicingService } from './services/sales-order-invoicing.service';
import { ShippingsModule } from '../shippings/shippings.module';
import { WarehouseControlModule } from '../warehouse-control/warehouse-control.module';
import { MailerConfigurationModule } from '../mailer-configuration/mailer-configuration.module';
import { SalesOrderInvoiceEmailService } from './services/sales-order-invoice-email.service';
import { CustomerDebtLedgerModule } from '../accounting/customer-debt-ledger.module';
import { ExchangeRateModule } from '../exchange-rate/exchange-rate.module';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { CustomersModule } from '../customers/customers.module';
import { LogisticsRoutesModule } from '../logistics-routes/logistics-routes.module';
import { BackgroundProcessesModule } from '../background-processes/background-processes.module';
import { SalesOrderStockWaitService } from './services/sales-order-stock-wait.service';

import { CustomerOptionsService } from './services/customer-options.service';
import { DocumentFormatsModule } from '../document-formats/document-formats.module';
import { OrderDocumentService } from './services/order-document.service';

@Module({
  imports: [
    DocumentFormatsModule,
    TypeOrmModule.forFeature([
      SalesOrder,
      SalesOrderDetail,
      SalesOrderBatchAllocation,
      SalesOrderDocument,
      SalesOrderDocumentType,
      SalesOrderPayment,
      SalesOrderPaymentDocument,
      SalesOrderInvoiceEmail,
      SalesOrderInvoiceEmailTemplate,
      InventoryBatch,
      PosSaleCollection,
      BillingBranch,
      Warehouse,
      User,
      Customer,
      ElectronicInvoice,
      ServiceSubscriptionPeriod,
      SalesOrderCreationSettings,
    ]),
    AuthModule,
    RBACModule,
    InventoryModule,
    InventoryStockLedgerModule,
    ProductsModule,
    GlobalDiscountsModule,
    ElectronicInvoicingModule,
    forwardRef(() => PosShiftsModule),
    PosCancellationsModule,
    ShippingsModule,
    WarehouseControlModule,
    MailerConfigurationModule,
    CustomerDebtLedgerModule,
    ExchangeRateModule,
    WhatsappModule,
    CustomersModule,
    LogisticsRoutesModule,
    BackgroundProcessesModule,
  ],
  controllers: [SalesOrderController, RemissionController, CreditNoteController],
  providers: [
    CustomerOptionsService,
    SalesOrderService,
    SalesOrderFolioService,
    SalesOrderFulfillmentService,
    SalesOrderPdfService,
    SalesOrderDocumentsService,
    SalesOrderPosReceiptService,
    SalesOrderExportService,
    SalesOrderInvoicingService,
    PaymentComplementService,
    SalesOrderProductsPickerService,
    SalesOrderInvoiceEmailService,
    SalesOrderCreationSettingsService,
    SalesOrderStockWaitService,
    SalesOrderRedeliveryService,
    SalesOrderChangeNoticeService,
    SalesOrderConfirmationService,
    RemissionService,
    CreditNoteService,
    OrderDocumentService,
    ProductMovementHistoryService,
    S3Service,
  ],
  exports: [
    SalesOrderService,
    SalesOrderInvoicingService,
    PaymentComplementService,
    SalesOrderPosReceiptService,
    SalesOrderFulfillmentService,
    SalesOrderPdfService,
    SalesOrderProductsPickerService,
    SalesOrderStockWaitService,
    SalesOrderRedeliveryService,
    SalesOrderCreationSettingsService,
    OrderDocumentService,
    RemissionService,
    SalesOrderInvoiceEmailService,
  ],
})
export class SalesOrdersModule {}
