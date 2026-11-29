import { CustomersService } from './customers.service';
import { PermissionService } from '../rbac/services/permission.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { QueryCustomersDto } from './dto/query-customers.dto';
import { QueryCustomersExportDto } from './dto/query-customers-export.dto';
import { CreateCustomerAddressDto, UpdateCustomerAddressDto } from './dto/customer-address.dto';
import { CustomersExportService } from './services/customers-export.service';
import { CustomerProductInsightsService } from './services/customer-product-insights.service';
import { QueryCustomerProductInsightsDto } from './dto/query-customer-product-insights.dto';
import { CustomerGroupsService } from './customer-groups.service';
import { CheckCustomerDuplicatesDto } from './dto/check-customer-duplicates.dto';
import { UpsertCustomerCreditsDto } from './dto/upsert-customer-credit.dto';
import { UpsertCustomerPriceListsDto } from './dto/upsert-customer-price-lists.dto';
import { CustomerPriceListService } from './services/customer-price-list.service';
import { CustomerListSettingsService } from './services/customer-list-settings.service';
import { UpdateCustomerListSettingsDto } from './dto/update-customer-list-settings.dto';
export declare class CustomersController {
    private readonly customersService;
    private readonly exportService;
    private readonly productInsightsService;
    private readonly customerGroupsService;
    private readonly customerPriceListService;
    private readonly permissionService;
    private readonly listSettings;
    constructor(customersService: CustomersService, exportService: CustomersExportService, productInsightsService: CustomerProductInsightsService, customerGroupsService: CustomerGroupsService, customerPriceListService: CustomerPriceListService, permissionService: PermissionService, listSettings: CustomerListSettingsService);
    private stripInsightWithoutPermission;
    create(dto: CreateCustomerDto, req: any): Promise<{
        credit_enabled?: boolean;
        credit_days?: number | null | undefined;
        credit_amount?: number | null | undefined;
        group_id: string | null;
        phone: string | undefined;
        phone_code: string | undefined;
        additional_phone: string | undefined;
        additional_phone_code: string | undefined;
        warehouse: import("../../entities/warehouse").Warehouse | null | undefined;
        registered_fiscal_configuration_id: string | null;
        registered_billing_branch_id: string | null;
        assigned_seller_user_id: string | null;
        registered_by_user_id: string | null;
        tenant_id: string;
        status: import("../../entities/customers/customer-status.entity").CustomerStatus;
        status_id?: number;
        name: string;
        lastname?: string;
        email?: string;
        phone_country?: string;
        country?: string;
        company_name?: string;
        website?: string;
        additional_name?: string;
        additional_lastname?: string;
        additional_email?: string;
        additional_phone_country?: string;
        fiscal_rfc?: string;
        fiscal_razon_social?: string;
        fiscal_person_type?: "fisica" | "moral" | "otro";
        fiscal_address?: string;
        fiscal_street?: string;
        fiscal_exterior_number?: string;
        fiscal_interior_number?: string;
        fiscal_colonia?: string;
        fiscal_localidad?: string;
        fiscal_municipio?: string;
        fiscal_country?: string;
        fiscal_city?: string;
        fiscal_state?: string;
        fiscal_postal_code?: string;
        warehouse_id?: string;
        auto_generate_invoice?: boolean;
    } & import("../../entities/customers/customer.entity").Customer>;
    checkDuplicates(dto: CheckCustomerDuplicatesDto, req: any): Promise<{
        found: boolean;
        matches: import("./customers.service").CustomerDuplicateMatch[];
    }>;
    updateListSettings(dto: UpdateCustomerListSettingsDto, req: any): Promise<import("./utils/customer-list-settings.util").CustomerListSettings>;
    setDefaultRoute(id: string, body: {
        route_id?: string | null;
    }, req: any): Promise<{
        id: number;
        default_route_id: string | null;
    }>;
    update(id: string, dto: UpdateCustomerDto, req: any): Promise<{
        assignment_history: import("../../common/utils/assignment-change.util").AssignmentHistoryRow[];
        credits: import("./utils/customer-credit.util").CustomerCreditFiscalSnapshot[];
        credit_enabled: boolean;
        allow_credit_exceed: boolean;
        credit_days: number | null;
        credit_amount: number;
        credit_currency: "USD" | "MXN";
        credit_used: number;
        credit_available: number;
        credit_usage_percent: number;
        auto_generate_invoice: boolean;
        fiscal_ready_for_invoice: boolean;
        fiscal_missing_fields: ("fiscal_rfc" | "fiscal_razon_social" | "fiscal_postal_code")[];
    }>;
    applySatConstancia(id: string, file: {
        buffer?: Buffer;
        mimetype?: string;
        originalname?: string;
        size?: number;
    }, req: any): Promise<{
        assignment_history: import("../../common/utils/assignment-change.util").AssignmentHistoryRow[];
        credits: import("./utils/customer-credit.util").CustomerCreditFiscalSnapshot[];
        credit_enabled: boolean;
        allow_credit_exceed: boolean;
        credit_days: number | null;
        credit_amount: number;
        credit_currency: "USD" | "MXN";
        credit_used: number;
        credit_available: number;
        credit_usage_percent: number;
        auto_generate_invoice: boolean;
        fiscal_ready_for_invoice: boolean;
        fiscal_missing_fields: ("fiscal_rfc" | "fiscal_razon_social" | "fiscal_postal_code")[];
    }>;
    findAllStatuses(): Promise<import("../../entities/customers/customer-status.entity").CustomerStatus[]>;
    findGroups(req: any): Promise<import("./customer-groups.service").CustomerGroupOption[]>;
    getRegistrationOptions(req: any): Promise<{
        fiscal_configurations: {
            id: string;
            razon_social: string;
            rfc: string;
            status: string;
            branches: {
                id: string;
                name: string;
            }[];
        }[];
        users: {
            id: string;
            first_name: string;
            last_name: string;
            email: string | null;
        }[];
        sellers: {
            id: string;
            first_name: string;
            last_name: string;
            email: string | null;
            pos_user_code: number | null;
        }[];
    }>;
    getListSettings(req: any): Promise<import("./utils/customer-list-settings.util").CustomerListSettings>;
    exportExcel(query: QueryCustomersExportDto, req: any, res: any): Promise<void>;
    getListStats(query: QueryCustomersDto, req: any): Promise<import("./customers.service").CustomerListStats>;
    findAll(query: QueryCustomersDto, req: any): Promise<any>;
    getAssignmentHistory(id: string, req: any): Promise<{
        data: import("../../common/utils/assignment-change.util").AssignmentHistoryRow[];
        total: number;
    }>;
    listCredits(id: string, req: any): Promise<import("./utils/customer-credit.util").CustomerCreditFiscalSnapshot[]>;
    upsertCredits(id: string, dto: UpsertCustomerCreditsDto, req: any): Promise<import("./utils/customer-credit.util").CustomerCreditFiscalSnapshot[]>;
    listPriceLists(id: string, req: any): Promise<{
        price_lists: import("./services/customer-price-list.service").CustomerPriceListView[];
    }>;
    upsertPriceLists(id: string, dto: UpsertCustomerPriceListsDto, req: any): Promise<{
        price_lists: import("./services/customer-price-list.service").CustomerPriceListView[];
    }>;
    findOne(id: string, fiscalConfigurationId: string | undefined, req: any): Promise<{
        assignment_history: import("../../common/utils/assignment-change.util").AssignmentHistoryRow[];
        credits: import("./utils/customer-credit.util").CustomerCreditFiscalSnapshot[];
        credit_enabled: boolean;
        allow_credit_exceed: boolean;
        credit_days: number | null;
        credit_amount: number;
        credit_currency: "USD" | "MXN";
        credit_used: number;
        credit_available: number;
        credit_usage_percent: number;
        auto_generate_invoice: boolean;
        fiscal_ready_for_invoice: boolean;
        fiscal_missing_fields: ("fiscal_rfc" | "fiscal_razon_social" | "fiscal_postal_code")[];
    } | null>;
    salesStats(id: string, req: any): Promise<{
        orders_count: number;
        active_orders_count: number;
        cancelled_count: number;
        sales_total: number;
        paid_total: number;
        paid_count: number;
        pending_total: number;
        pending_count: number;
        invoiced_count: number;
        average_order: number;
        last_order_at: string | Date | null;
        last_order_folio: string | null;
    }>;
    purchaseTrend(id: string, req: any): Promise<{
        from: string;
        to: string;
        total: number;
        orders_count: number;
        months: import("./utils/customer-purchase-trend.util").PurchaseTrendMonthPoint[];
        currency: string;
    }>;
    getProductInsights(id: string, query: QueryCustomerProductInsightsDto, req: any): Promise<{
        customer_id: number;
        most_purchased: {
            product_id: string;
            name: string | null;
            sku: string | null;
            photo: string | null;
            category_id: string | null;
            category_name: string | null;
            subcategory_id: string | null;
            subcategory_name: string | null;
            times_ordered: number;
            total_quantity: number;
            total_amount: number;
            last_purchased_at: string | null;
        }[];
        recommended: {
            product_id: string;
            name: string;
            sku: string;
            photo: string | null;
            category_id: string | null;
            category_name: string | null;
            subcategory_id: string | null;
            subcategory_name: string | null;
            reason: string;
            reason_label: string;
        }[];
    }>;
    remove(id: string, req: any): void;
    getAddresses(id: string, req: any): Promise<import("../../entities/customers/customer-address.entity").CustomerAddress[]>;
    createAddress(id: string, dto: CreateCustomerAddressDto, req: any): Promise<import("../../entities/customers/customer-address.entity").CustomerAddress>;
    updateAddress(id: string, addressId: string, dto: UpdateCustomerAddressDto, req: any): Promise<import("../../entities/customers/customer-address.entity").CustomerAddress>;
    getActivities(id: string, req: any): Promise<import("../../entities/customers/customer-activity.entity").CustomerActivity[]>;
}
