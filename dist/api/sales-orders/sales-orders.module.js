"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalesOrdersModule = void 0;
const pos_cancellations_module_1 = require("../pos-cancellations/pos-cancellations.module");
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const sales_orders_1 = require("../../entities/sales-orders");
const inventory_batch_entity_1 = require("../../entities/purchase-orders/inventory-batch.entity");
const auth_module_1 = require("../auth/auth.module");
const rbac_module_1 = require("../rbac/rbac.module");
const inventory_module_1 = require("../inventory/inventory.module");
const inventory_stock_ledger_module_1 = require("../inventory/inventory-stock-ledger.module");
const pos_shifts_module_1 = require("../pos-shifts/pos-shifts.module");
const products_module_1 = require("../products/products.module");
const global_discounts_module_1 = require("../global-discounts/global-discounts.module");
const s3_service_1 = require("../../common/services/s3.service");
const sales_order_controller_1 = require("./controllers/sales-order.controller");
const sales_order_service_1 = require("./services/sales-order.service");
const product_movement_history_service_1 = require("./services/product-movement-history.service");
const remission_service_1 = require("./services/remission.service");
const remission_controller_1 = require("./controllers/remission.controller");
const credit_note_controller_1 = require("./controllers/credit-note.controller");
const credit_note_service_1 = require("./services/credit-note.service");
const sales_order_confirmation_service_1 = require("./services/sales-order-confirmation.service");
const sales_order_change_notice_service_1 = require("./services/sales-order-change-notice.service");
const sales_order_redelivery_service_1 = require("./services/sales-order-redelivery.service");
const sales_order_folio_service_1 = require("./services/sales-order-folio.service");
const sales_order_fulfillment_service_1 = require("./services/sales-order-fulfillment.service");
const sales_order_pdf_service_1 = require("./services/sales-order-pdf.service");
const sales_order_documents_service_1 = require("./services/sales-order-documents.service");
const sales_order_pos_receipt_service_1 = require("./services/sales-order-pos-receipt.service");
const sales_order_export_service_1 = require("./services/sales-order-export.service");
const sales_order_products_picker_service_1 = require("./services/sales-order-products-picker.service");
const pos_sale_collection_entity_1 = require("../../entities/pos/pos-sale-collection.entity");
const billing_branch_entity_1 = require("../../entities/billing/billing-branch.entity");
const warehouse_entity_1 = require("../../entities/warehouse/warehouse.entity");
const user_entity_1 = require("../../entities/users/user.entity");
const customer_entity_1 = require("../../entities/customers/customer.entity");
const electronic_invoicing_1 = require("../../entities/electronic-invoicing");
const service_subscription_period_entity_1 = require("../../entities/service-subscriptions/service-subscription-period.entity");
const sales_order_creation_settings_entity_1 = require("../../entities/sales-orders/sales-order-creation-settings.entity");
const sales_order_creation_settings_service_1 = require("./services/sales-order-creation-settings.service");
const electronic_invoicing_module_1 = require("../electronic-invoicing/electronic-invoicing.module");
const payment_complement_service_1 = require("./services/payment-complement.service");
const sales_order_invoicing_service_1 = require("./services/sales-order-invoicing.service");
const shippings_module_1 = require("../shippings/shippings.module");
const warehouse_control_module_1 = require("../warehouse-control/warehouse-control.module");
const mailer_configuration_module_1 = require("../mailer-configuration/mailer-configuration.module");
const sales_order_invoice_email_service_1 = require("./services/sales-order-invoice-email.service");
const customer_debt_ledger_module_1 = require("../accounting/customer-debt-ledger.module");
const exchange_rate_module_1 = require("../exchange-rate/exchange-rate.module");
const whatsapp_module_1 = require("../whatsapp/whatsapp.module");
const customers_module_1 = require("../customers/customers.module");
const logistics_routes_module_1 = require("../logistics-routes/logistics-routes.module");
const background_processes_module_1 = require("../background-processes/background-processes.module");
const sales_order_stock_wait_service_1 = require("./services/sales-order-stock-wait.service");
const customer_options_service_1 = require("./services/customer-options.service");
const document_formats_module_1 = require("../document-formats/document-formats.module");
const order_document_service_1 = require("./services/order-document.service");
let SalesOrdersModule = class SalesOrdersModule {
};
exports.SalesOrdersModule = SalesOrdersModule;
exports.SalesOrdersModule = SalesOrdersModule = __decorate([
    (0, common_1.Module)({
        imports: [
            document_formats_module_1.DocumentFormatsModule,
            typeorm_1.TypeOrmModule.forFeature([
                sales_orders_1.SalesOrder,
                sales_orders_1.SalesOrderDetail,
                sales_orders_1.SalesOrderBatchAllocation,
                sales_orders_1.SalesOrderDocument,
                sales_orders_1.SalesOrderDocumentType,
                sales_orders_1.SalesOrderPayment,
                sales_orders_1.SalesOrderPaymentDocument,
                sales_orders_1.SalesOrderInvoiceEmail,
                sales_orders_1.SalesOrderInvoiceEmailTemplate,
                inventory_batch_entity_1.InventoryBatch,
                pos_sale_collection_entity_1.PosSaleCollection,
                billing_branch_entity_1.BillingBranch,
                warehouse_entity_1.Warehouse,
                user_entity_1.User,
                customer_entity_1.Customer,
                electronic_invoicing_1.ElectronicInvoice,
                service_subscription_period_entity_1.ServiceSubscriptionPeriod,
                sales_order_creation_settings_entity_1.SalesOrderCreationSettings,
            ]),
            auth_module_1.AuthModule,
            rbac_module_1.RBACModule,
            inventory_module_1.InventoryModule,
            inventory_stock_ledger_module_1.InventoryStockLedgerModule,
            products_module_1.ProductsModule,
            global_discounts_module_1.GlobalDiscountsModule,
            electronic_invoicing_module_1.ElectronicInvoicingModule,
            (0, common_1.forwardRef)(() => pos_shifts_module_1.PosShiftsModule),
            pos_cancellations_module_1.PosCancellationsModule,
            shippings_module_1.ShippingsModule,
            warehouse_control_module_1.WarehouseControlModule,
            mailer_configuration_module_1.MailerConfigurationModule,
            customer_debt_ledger_module_1.CustomerDebtLedgerModule,
            exchange_rate_module_1.ExchangeRateModule,
            whatsapp_module_1.WhatsappModule,
            customers_module_1.CustomersModule,
            logistics_routes_module_1.LogisticsRoutesModule,
            background_processes_module_1.BackgroundProcessesModule,
        ],
        controllers: [sales_order_controller_1.SalesOrderController, remission_controller_1.RemissionController, credit_note_controller_1.CreditNoteController],
        providers: [
            customer_options_service_1.CustomerOptionsService,
            sales_order_service_1.SalesOrderService,
            sales_order_folio_service_1.SalesOrderFolioService,
            sales_order_fulfillment_service_1.SalesOrderFulfillmentService,
            sales_order_pdf_service_1.SalesOrderPdfService,
            sales_order_documents_service_1.SalesOrderDocumentsService,
            sales_order_pos_receipt_service_1.SalesOrderPosReceiptService,
            sales_order_export_service_1.SalesOrderExportService,
            sales_order_invoicing_service_1.SalesOrderInvoicingService,
            payment_complement_service_1.PaymentComplementService,
            sales_order_products_picker_service_1.SalesOrderProductsPickerService,
            sales_order_invoice_email_service_1.SalesOrderInvoiceEmailService,
            sales_order_creation_settings_service_1.SalesOrderCreationSettingsService,
            sales_order_stock_wait_service_1.SalesOrderStockWaitService,
            sales_order_redelivery_service_1.SalesOrderRedeliveryService,
            sales_order_change_notice_service_1.SalesOrderChangeNoticeService,
            sales_order_confirmation_service_1.SalesOrderConfirmationService,
            remission_service_1.RemissionService,
            credit_note_service_1.CreditNoteService,
            order_document_service_1.OrderDocumentService,
            product_movement_history_service_1.ProductMovementHistoryService,
            s3_service_1.S3Service,
        ],
        exports: [
            sales_order_service_1.SalesOrderService,
            sales_order_invoicing_service_1.SalesOrderInvoicingService,
            payment_complement_service_1.PaymentComplementService,
            sales_order_pos_receipt_service_1.SalesOrderPosReceiptService,
            sales_order_fulfillment_service_1.SalesOrderFulfillmentService,
            sales_order_pdf_service_1.SalesOrderPdfService,
            sales_order_products_picker_service_1.SalesOrderProductsPickerService,
            sales_order_stock_wait_service_1.SalesOrderStockWaitService,
            sales_order_redelivery_service_1.SalesOrderRedeliveryService,
            sales_order_creation_settings_service_1.SalesOrderCreationSettingsService,
            order_document_service_1.OrderDocumentService,
            remission_service_1.RemissionService,
            sales_order_invoice_email_service_1.SalesOrderInvoiceEmailService,
        ],
    })
], SalesOrdersModule);
//# sourceMappingURL=sales-orders.module.js.map