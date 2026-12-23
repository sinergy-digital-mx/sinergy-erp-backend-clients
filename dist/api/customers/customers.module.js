"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomersModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const customers_controller_1 = require("./customers.controller");
const customers_service_1 = require("./customers.service");
const customers_export_service_1 = require("./services/customers-export.service");
const customer_groups_controller_1 = require("./customer-groups.controller");
const customer_groups_service_1 = require("./customer-groups.service");
const customer_activities_controller_1 = require("./customer-activities.controller");
const customer_activities_service_1 = require("./customer-activities.service");
const customer_documents_controller_1 = require("./customer-documents.controller");
const customer_documents_service_1 = require("./customer-documents.service");
const customer_status_entity_1 = require("../../entities/customers/customer-status.entity");
const customer_entity_1 = require("../../entities/customers/customer.entity");
const customer_credit_entity_1 = require("../../entities/customers/customer-credit.entity");
const customer_price_list_entity_1 = require("../../entities/customers/customer-price-list.entity");
const price_list_entity_1 = require("../../entities/products/price-list.entity");
const customer_assignment_change_entity_1 = require("../../entities/customers/customer-assignment-change.entity");
const customer_group_entity_1 = require("../../entities/customers/customer-group.entity");
const customer_activity_entity_1 = require("../../entities/customers/customer-activity.entity");
const customer_document_entity_1 = require("../../entities/customers/customer-document.entity");
const document_type_entity_1 = require("../../entities/customers/document-type.entity");
const warehouse_entity_1 = require("../../entities/warehouse/warehouse.entity");
const billing_branch_entity_1 = require("../../entities/billing/billing-branch.entity");
const fiscal_configuration_entity_1 = require("../../entities/billing/fiscal-configuration.entity");
const user_entity_1 = require("../../entities/users/user.entity");
const customer_address_entity_1 = require("../../entities/customers/customer-address.entity");
const sales_order_entity_1 = require("../../entities/sales-orders/sales-order.entity");
const sales_order_detail_entity_1 = require("../../entities/sales-orders/sales-order-detail.entity");
const sales_order_payment_entity_1 = require("../../entities/sales-orders/sales-order-payment.entity");
const electronic_invoice_entity_1 = require("../../entities/electronic-invoicing/electronic-invoice.entity");
const quotation_entity_1 = require("../../entities/quotations/quotation.entity");
const advance_shift_payment_entity_1 = require("../../entities/pos/advance-shift-payment.entity");
const product_entity_1 = require("../../entities/products/product.entity");
const s3_service_1 = require("../../common/services/s3.service");
const rbac_module_1 = require("../rbac/rbac.module");
const customer_product_insights_service_1 = require("./services/customer-product-insights.service");
const customer_consumption_service_1 = require("./services/customer-consumption.service");
const product_uom_entity_1 = require("../../entities/products/product-uom.entity");
const customer_credit_service_1 = require("./services/customer-credit.service");
const customer_price_list_service_1 = require("./services/customer-price-list.service");
const customer_assignment_service_1 = require("./services/customer-assignment.service");
const customer_list_settings_service_1 = require("./services/customer-list-settings.service");
const customer_product_entity_1 = require("../../entities/customers/customer-product.entity");
const customer_product_service_1 = require("./services/customer-product.service");
const customer_list_settings_entity_1 = require("../../entities/customers/customer-list-settings.entity");
const exchange_rate_module_1 = require("../exchange-rate/exchange-rate.module");
const logistics_routes_module_1 = require("../logistics-routes/logistics-routes.module");
let CustomersModule = class CustomersModule {
};
exports.CustomersModule = CustomersModule;
exports.CustomersModule = CustomersModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                customer_entity_1.Customer,
                customer_credit_entity_1.CustomerCredit,
                customer_price_list_entity_1.CustomerPriceList,
                price_list_entity_1.PriceList,
                customer_assignment_change_entity_1.CustomerAssignmentChange,
                customer_status_entity_1.CustomerStatus,
                customer_group_entity_1.CustomerGroup,
                customer_activity_entity_1.CustomerActivity,
                customer_document_entity_1.CustomerDocument,
                document_type_entity_1.DocumentType,
                warehouse_entity_1.Warehouse,
                billing_branch_entity_1.BillingBranch,
                fiscal_configuration_entity_1.FiscalConfiguration,
                user_entity_1.User,
                customer_address_entity_1.CustomerAddress,
                sales_order_entity_1.SalesOrder,
                sales_order_detail_entity_1.SalesOrderDetail,
                sales_order_payment_entity_1.SalesOrderPayment,
                electronic_invoice_entity_1.ElectronicInvoice,
                quotation_entity_1.Quotation,
                advance_shift_payment_entity_1.AdvanceShiftPayment,
                product_entity_1.Product,
                customer_list_settings_entity_1.CustomerListSettings,
                customer_product_entity_1.CustomerProduct,
                product_uom_entity_1.ProductUoM,
            ]),
            rbac_module_1.RBACModule,
            exchange_rate_module_1.ExchangeRateModule,
            logistics_routes_module_1.LogisticsRoutesModule,
        ],
        providers: [
            customers_service_1.CustomersService,
            customers_export_service_1.CustomersExportService,
            customer_groups_service_1.CustomerGroupsService,
            customer_activities_service_1.CustomerActivitiesService,
            customer_documents_service_1.CustomerDocumentsService,
            customer_product_insights_service_1.CustomerProductInsightsService,
            customer_consumption_service_1.CustomerConsumptionService,
            customer_credit_service_1.CustomerCreditService,
            customer_price_list_service_1.CustomerPriceListService,
            customer_product_service_1.CustomerProductService,
            customer_assignment_service_1.CustomerAssignmentService,
            customer_list_settings_service_1.CustomerListSettingsService,
            s3_service_1.S3Service,
        ],
        controllers: [
            customers_controller_1.CustomersController,
            customer_groups_controller_1.CustomerGroupsController,
            customer_activities_controller_1.CustomerActivitiesController,
            customer_documents_controller_1.CustomerDocumentsController,
            customer_documents_controller_1.DocumentTypesController,
        ],
        exports: [customer_product_service_1.CustomerProductService, customers_service_1.CustomersService, customer_credit_service_1.CustomerCreditService, customer_groups_service_1.CustomerGroupsService, customer_assignment_service_1.CustomerAssignmentService],
    })
], CustomersModule);
//# sourceMappingURL=customers.module.js.map