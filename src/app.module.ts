import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { typeOrmModuleOptions } from './database/typeorm.options';
import { UsersModule } from './api/users/users.module';
import { LeadsModule } from './api/leads/leads.module';
import { CustomersModule } from './api/customers/customers.module';
import { CrmModule } from './api/crm/crm.module';
import { AuthModule } from './api/auth/auth.module';
import { RBACModule } from './api/rbac/rbac.module';
import { EmailModule } from './api/email/email.module';
import { PropertiesModule } from './api/properties/properties.module';
import { ContractsModule } from './api/contracts/contracts.module';
import { CatalogsModule } from './api/catalogs/catalogs.module';
import { VendorModule } from './api/vendor/vendor.module';
import { WarehouseModule } from './api/warehouse/warehouse.module';
import { CategoriesModule } from './api/categories/categories.module';
import { BillingModule } from './api/billing/billing.module';
import { ElectronicInvoicingModule } from './api/electronic-invoicing/electronic-invoicing.module';
import { PosShiftsModule } from './api/pos-shifts/pos-shifts.module';
import { PosSettingsModule } from './api/pos-configuration/pos-settings.module';
import { UoMCatalogModule } from './api/uom-catalog/uom-catalog.module';
import { ProductsModule } from './api/products/products.module';
import { MailerConfigurationModule } from './api/mailer-configuration/mailer-configuration.module';
import { EmailTemplatesModule } from './api/email-templates/email-templates.module';
import { PurchaseOrdersModule } from './api/purchase-orders/purchase-orders.module';
import { InventoryModule } from './api/inventory/inventory.module';
import { SalesOrdersModule } from './api/sales-orders/sales-orders.module';
import { QuotationsModule } from './api/quotations/quotations.module';
import { SalesReportsModule } from './api/sales-reports/sales-reports.module';
import { CustomerSalesReportsModule } from './api/customer-sales-reports/customer-sales-reports.module';
import { ReportsModule } from './api/reports/reports.module';
import { AccountingModule } from './api/accounting/accounting.module';
import { GeneralLedgerModule } from './api/general-ledger/general-ledger.module';
import { BulkEmailsModule } from './api/bulk-emails/bulk-emails.module';
import { ExchangeRateModule } from './api/exchange-rate/exchange-rate.module';
import { DivinoDashboardModule } from './api/divino-dashboard/divino-dashboard.module';
import { DivinoReservationFormatsModule } from './api/divino-reservation-formats/divino-reservation-formats.module';
import { GoalsModule } from './api/goals/goals.module';
import { GlobalDiscountsModule } from './api/global-discounts/global-discounts.module';
import { EmployeesModule } from './api/employees/employees.module';
import { AttendanceModule } from './api/attendance/attendance.module';
import { EmployeePortalModule } from './api/employee-portal/employee-portal.module';
import { TrucksModule } from './api/trucks/trucks.module';
import { ShippingsModule } from './api/shippings/shippings.module';
import { DriverPortalModule } from './api/driver-portal/driver-portal.module';
import { UnitReturnsModule } from './api/unit-returns/unit-returns.module';
import { DocumentFormatsModule } from './api/document-formats/document-formats.module';
import { DeliveryBillingModule } from './api/delivery-billing/delivery-billing.module';
import { GpsTrackingModule } from './api/gps-tracking/gps-tracking.module';
import { AiModule } from './api/ai/ai.module';
import { BackgroundProcessesModule } from './api/background-processes/background-processes.module';
import { WarehouseControlModule } from './api/warehouse-control/warehouse-control.module';
import { PlannerModule } from './api/planner/planner.module';
import { RealtimeModule } from './api/realtime/realtime.module';
import { LogisticsRoutesModule } from './api/logistics-routes/logistics-routes.module';
import { WasteModule } from './api/waste/waste.module';
import { MadereriaInventoryImportModule } from './api/madereria-inventory-import/madereria-inventory-import.module';
import { SelfInvoiceModule } from './api/self-invoice/self-invoice.module';
import { PublicLeadsModule } from './api/public-leads/public-leads.module';
import { ServiceSubscriptionsModule } from './api/service-subscriptions/service-subscriptions.module';
import { WhatsappModule } from './api/whatsapp/whatsapp.module';
import { NotificationsModule } from './api/notifications/notifications.module';
import { SystemVersionsModule } from './api/system-versions/system-versions.module';
import { ErrorLogsModule } from './api/error-logs/error-logs.module';
import { QzModule } from './api/qz/qz.module';
import { AccessAssistantModule } from './api/access-assistant/access-assistant.module';
import { PriceUpdatesModule } from './api/price-updates/price-updates.module';
import { PermissionVersionGuard } from './api/auth/guards/permission-version.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(typeOrmModuleOptions),
    UsersModule,
    LeadsModule,
    CustomersModule,
    CrmModule,
    AuthModule,
    RBACModule,
    EmailModule,
    MailerConfigurationModule,
    EmailTemplatesModule,
    PropertiesModule,
    ContractsModule,
    CatalogsModule,
    VendorModule,
    WarehouseModule,
    CategoriesModule,
    BillingModule,
    ElectronicInvoicingModule,
    PosShiftsModule,
    PosSettingsModule,
    UoMCatalogModule,
    ProductsModule,
    PurchaseOrdersModule,
    InventoryModule,
    SalesOrdersModule,
    QuotationsModule,
    SalesReportsModule,
    CustomerSalesReportsModule,
    ReportsModule,
    AccountingModule,
    GeneralLedgerModule,
    BulkEmailsModule,
    ExchangeRateModule,
    DivinoDashboardModule,
    DivinoReservationFormatsModule,
    GoalsModule,
    GlobalDiscountsModule,
    EmployeesModule,
    AttendanceModule,
    EmployeePortalModule,
    TrucksModule,
    ShippingsModule,
    DriverPortalModule,
    UnitReturnsModule,
    DeliveryBillingModule,
    DocumentFormatsModule,
    GpsTrackingModule,
    AiModule,
    BackgroundProcessesModule,
    WarehouseControlModule,
    PlannerModule,
    RealtimeModule,
    LogisticsRoutesModule,
    WasteModule,
    MadereriaInventoryImportModule,
    SelfInvoiceModule,
    PublicLeadsModule,
    ServiceSubscriptionsModule,
    WhatsappModule,
    NotificationsModule,
    SystemVersionsModule,
    ErrorLogsModule,
    QzModule,
    AccessAssistantModule,
    PriceUpdatesModule,
  ],
  providers: [],
})
export class AppModule { }
