"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuotationsModule = void 0;
const pos_cancellations_module_1 = require("../pos-cancellations/pos-cancellations.module");
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const quotations_1 = require("../../entities/quotations");
const auth_module_1 = require("../auth/auth.module");
const rbac_module_1 = require("../rbac/rbac.module");
const inventory_module_1 = require("../inventory/inventory.module");
const products_module_1 = require("../products/products.module");
const global_discounts_module_1 = require("../global-discounts/global-discounts.module");
const pos_shifts_module_1 = require("../pos-shifts/pos-shifts.module");
const sales_orders_module_1 = require("../sales-orders/sales-orders.module");
const electronic_invoicing_module_1 = require("../electronic-invoicing/electronic-invoicing.module");
const mailer_configuration_module_1 = require("../mailer-configuration/mailer-configuration.module");
const s3_service_1 = require("../../common/services/s3.service");
const billing_branch_entity_1 = require("../../entities/billing/billing-branch.entity");
const warehouse_entity_1 = require("../../entities/warehouse/warehouse.entity");
const user_entity_1 = require("../../entities/users/user.entity");
const user_billing_branch_entity_1 = require("../../entities/users/user-billing-branch.entity");
const customer_entity_1 = require("../../entities/customers/customer.entity");
const sales_order_entity_1 = require("../../entities/sales-orders/sales-order.entity");
const quotation_controller_1 = require("./controllers/quotation.controller");
const quotation_service_1 = require("./services/quotation.service");
const quotation_folio_service_1 = require("./services/quotation-folio.service");
const quotation_pdf_service_1 = require("./services/quotation-pdf.service");
const quotation_documents_service_1 = require("./services/quotation-documents.service");
const quotation_email_service_1 = require("./services/quotation-email.service");
const quotation_expiration_service_1 = require("./services/quotation-expiration.service");
const quotation_advance_invoice_service_1 = require("./services/quotation-advance-invoice.service");
const customers_module_1 = require("../customers/customers.module");
let QuotationsModule = class QuotationsModule {
};
exports.QuotationsModule = QuotationsModule;
exports.QuotationsModule = QuotationsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                quotations_1.Quotation,
                quotations_1.QuotationDetail,
                quotations_1.QuotationDocument,
                quotations_1.QuotationDocumentType,
                quotations_1.QuotationEmail,
                billing_branch_entity_1.BillingBranch,
                warehouse_entity_1.Warehouse,
                user_entity_1.User,
                user_billing_branch_entity_1.UserBillingBranch,
                customer_entity_1.Customer,
                sales_order_entity_1.SalesOrder,
            ]),
            auth_module_1.AuthModule,
            rbac_module_1.RBACModule,
            inventory_module_1.InventoryModule,
            products_module_1.ProductsModule,
            global_discounts_module_1.GlobalDiscountsModule,
            (0, common_1.forwardRef)(() => pos_shifts_module_1.PosShiftsModule),
            pos_cancellations_module_1.PosCancellationsModule,
            (0, common_1.forwardRef)(() => sales_orders_module_1.SalesOrdersModule),
            electronic_invoicing_module_1.ElectronicInvoicingModule,
            mailer_configuration_module_1.MailerConfigurationModule,
            customers_module_1.CustomersModule,
        ],
        controllers: [quotation_controller_1.QuotationController],
        providers: [
            quotation_service_1.QuotationService,
            quotation_folio_service_1.QuotationFolioService,
            quotation_pdf_service_1.QuotationPdfService,
            quotation_documents_service_1.QuotationDocumentsService,
            quotation_email_service_1.QuotationEmailService,
            quotation_expiration_service_1.QuotationExpirationService,
            quotation_advance_invoice_service_1.QuotationAdvanceInvoiceService,
            s3_service_1.S3Service,
        ],
        exports: [quotation_service_1.QuotationService, quotation_advance_invoice_service_1.QuotationAdvanceInvoiceService],
    })
], QuotationsModule);
//# sourceMappingURL=quotations.module.js.map