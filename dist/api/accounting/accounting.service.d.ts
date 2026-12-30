import { Repository } from 'typeorm';
import { SalesOrder } from '../../entities/sales-orders/sales-order.entity';
import { PosSaleCollection } from '../../entities/pos/pos-sale-collection.entity';
import { PosDailyShift } from '../../entities/pos/pos-daily-shift.entity';
import { PosDailyShiftStatus } from '../../entities/pos/pos-daily-shift-status.enum';
import { ElectronicInvoice } from '../../entities/electronic-invoicing/electronic-invoice.entity';
import { PurchaseOrderBatch } from '../../entities/purchase-orders/purchase-order-batch.entity';
import { Vendor } from '../../entities/vendor/vendor.entity';
import { VendorCreditLedgerService } from '../vendor/services/vendor-credit-ledger.service';
import { User } from '../../entities/users/user.entity';
import { PosShiftsService } from '../pos-shifts/pos-shifts.service';
import { ExchangeRateService } from '../exchange-rate/exchange-rate.service';
import { AccountingReportPeriod, PosCollectionCustomerType, PosCollectionDateBasis, PosCollectionPaymentMethodFilter, QueryAccountsPayableDto, QueryAccountsReceivableDto, QueryAccountingBaseDto, QueryPosCollectionsDto, QueryPosTerminalSalesDto } from './dto/query-accounting-base.dto';
import { PosSalePaymentMethod } from '../../entities/pos/pos-sale-payment-method.enum';
import { PosCollectionPaymentMethodTotals } from './utils/pos-collection-payment-totals.util';
import { AccountsPayableVendorTotals, PayableCurrencyCode } from './utils/accounts-payable-currency.util';
import { AccountsReceivableAccountTotals } from './utils/accounts-receivable-currency.util';
type PosCollectionSaleKind = 'advance' | 'credit' | 'cash';
type PosCollectionUserRef = {
    id: string;
    first_name: string;
    last_name: string;
    pos_user_code: number | null;
};
type PosCollectionBranchRef = {
    id: string | null;
    code: string | null;
    city: string | null;
    label: string | null;
};
type PosCustomerFields = {
    customer_company_name: string | null;
    customer_person_name: string | null;
    customer_display_name: string | null;
};
type PosCollectionListRow = PosCustomerFields & {
    id: string;
    sales_order_id: string | null;
    is_credit_payment: boolean;
    sale_kind: PosCollectionSaleKind;
    document_kind: 'sales_order' | 'quotation';
    collection_id: string | null;
    folio: string;
    total: number;
    has_advance: boolean;
    advance_given: number;
    amount_pending: number;
    payment_status: string;
    general_status: string;
    created_at: Date;
    payment_date: string | null;
    collected_at: Date;
    shift_date: string | null;
    billing_branch: PosCollectionBranchRef | null;
    payment_method: string | null;
    payment_method_label: string;
    payment_breakdown_label: string | null;
    has_stamped_invoice: boolean;
    walk_in_name: string | null;
    walk_in_rfc: string | null;
    for_shipping: boolean;
    is_walk_in: boolean;
    seller_user: PosCollectionUserRef | null;
    collected_by_user: PosCollectionUserRef | null;
    source_quotation_folio: string | null;
};
export declare class AccountingService {
    private readonly salesOrderRepo;
    private readonly collectionRepo;
    private readonly dailyShiftRepo;
    private readonly electronicInvoiceRepo;
    private readonly purchaseOrderRepo;
    private readonly vendorRepo;
    private readonly userRepo;
    private readonly posShiftsService;
    private readonly exchangeRateService;
    private readonly vendorCreditLedger;
    constructor(salesOrderRepo: Repository<SalesOrder>, collectionRepo: Repository<PosSaleCollection>, dailyShiftRepo: Repository<PosDailyShift>, electronicInvoiceRepo: Repository<ElectronicInvoice>, purchaseOrderRepo: Repository<PurchaseOrderBatch>, vendorRepo: Repository<Vendor>, userRepo: Repository<User>, posShiftsService: PosShiftsService, exchangeRateService: ExchangeRateService, vendorCreditLedger: VendorCreditLedgerService);
    getPosSummary(tenantId: string, filters: QueryAccountingBaseDto): Promise<{
        filters_applied: {
            billing_branch_id: string;
            period: AccountingReportPeriod;
            date_from: string;
            date_to: string;
        };
        unclosed_shift_alert: import("../pos-shifts/utils/unclosed-shift-alert").UnclosedShiftAlert | null;
        summary: {
            orders_entered: number;
            amount_entered: number;
            orders_collected: number;
            amount_collected: number;
            orders_pending: number;
            amount_pending: number;
            orders_for_shipping: number;
            amount_for_shipping: number;
            orders_for_shipping_pending: number;
        };
        entered_orders: {
            id: string;
            folio: string | null;
            created_at: string;
            total: number;
            payment_status: string | null;
            has_advance: boolean;
            advance_given: number;
            amount_pending: number;
            for_shipping: boolean;
            sales_order_type: string | null;
            channel: string;
            terminal_name: string | null;
            customer_display_name: string | null;
            amount_collected: number;
            collected_at: string | null;
            invoice_id: string | null;
        }[];
        sales_terminals: {
            terminal_user_id: string;
            terminal_name: string;
            sales_count: number;
            amount_sold: number;
        }[];
        collection_terminal: {
            terminal_user_id: string | null;
            terminal_name: string | null;
            orders_collected: number;
            amount_collected: number;
            walk_in_count: number;
            invoiced_count: number;
            credit_count: number;
            daily_shifts_count: number;
            partial_shifts_count: number;
            open_daily_shift: {
                id: string;
                shift_date: string;
                status: PosDailyShiftStatus;
                is_previous_day: boolean;
                partial_shifts_count: number;
            } | null;
        };
    }>;
    getPosTerminalSales(tenantId: string, terminalUserId: string, filters: QueryPosTerminalSalesDto): Promise<{
        terminal_user_id: string;
        terminal_name: string;
        filters_applied: {
            billing_branch_id: string;
            period: AccountingReportPeriod;
            date_from: string;
            date_to: string;
        };
        data: {
            is_walk_in: boolean;
            seller_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
            } | null;
            customer_company_name: string | null;
            customer_person_name: string | null;
            customer_display_name: string | null;
            id: string;
            folio: string;
            total: number;
            payment_status: string;
            general_status: string;
            created_at: Date;
        }[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    getPosCollections(tenantId: string, filters: QueryPosCollectionsDto): Promise<{
        terminal_user_id: string | null;
        terminal_name: string | null;
        filters_applied: {
            billing_branch_id: string;
            period: AccountingReportPeriod;
            date_from: string;
            date_to: string;
            date_basis: PosCollectionDateBasis;
            customer_type: PosCollectionCustomerType;
            payment_method: PosCollectionPaymentMethodFilter | null;
            search: string | null;
        };
        summary: {
            orders_collected: number;
            amount_collected: number;
            walk_in_count: number;
            invoiced_count: number;
            by_payment_method: PosCollectionPaymentMethodTotals;
        };
        filtered_amount: number;
        data: PosCollectionListRow[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    exportPosCollectionsExcel(tenantId: string, filters: QueryPosCollectionsDto): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    private buildPosCollectionsExcel;
    private getPaidCreditCollections;
    private loadPaidCreditListing;
    private matchesPaidCreditFilters;
    private paymentCalendarDay;
    getPosDailyShifts(tenantId: string, filters: QueryAccountingBaseDto): Promise<{
        filters_applied: {
            billing_branch_id: string;
            period: AccountingReportPeriod;
            date_from: string;
            date_to: string;
        };
        data: {
            id: string;
            shift_date: string;
            status: PosDailyShiftStatus;
            is_previous_day: boolean;
            opening_cash_mxn: number;
            opening_cash_usd: number;
            terminal_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            terminal_name: string | null;
            billing_branch: {
                id: string;
                code: string;
                display_name: string;
            } | null;
            partial_shifts_count: number;
            removed_total_mxn: number;
            partial_shifts: {
                id: string;
                partial_number: number;
                removed_total_mxn: number;
                removed_total_usd: number;
                created_at: Date;
                notes: string | null;
                performed_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                } | null;
            }[];
        }[];
        total: number;
    }>;
    getPosDailyShiftDetail(tenantId: string, dailyShiftId: string): Promise<{
        id: string;
        shift_date: string;
        status: PosDailyShiftStatus;
        is_previous_day: boolean;
        opening_cash_mxn: number;
        opening_cash_usd: number;
        closed_at: Date | null;
        notes: string | null;
        created_at: Date;
        updated_at: Date;
        terminal_user: {
            id: string;
            first_name: string;
            last_name: string;
            email: string | null;
            billing_branch_id: string | null;
            pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            billing_branch: {
                id: string;
                code: string;
                fiscal_configuration: {
                    id: string;
                    razon_social: string;
                    rfc: string;
                } | null;
            } | null;
        } | null;
        billing_branch_id: string;
        billing_branch: {
            id: string;
            code: string;
            display_name: string;
            fiscal_configuration: {
                id: string;
                razon_social: string;
                rfc: string;
            } | null;
        } | null;
        sales_summary: {
            total_mxn: number;
            sales_count: number;
            seller_user_ids: string[];
            sellers_count: number;
        };
        partial_shifts: {
            id: string;
            partial_number: number;
            removed_total_mxn: number;
            removed_total_usd: number;
            total_mxn: number;
            total_usd: number;
            usd_exchange_rate: number | null;
            total_in_mxn: number | null;
            sales_total_mxn: number;
            sales_count: number;
            notes: string | null;
            created_at: Date;
            performed_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                email: string | null;
                pos_user_code: number | null;
            } | null;
            denominations: {
                id: string;
                currency: "MXN" | "USD";
                denomination: number;
                bill_count: number;
                amount: number;
            }[];
        }[];
        totals: {
            partial_shifts_count: number;
            removed_total_mxn: number;
            removed_total_usd: number;
            sales_total_mxn: number;
        };
        cash_drawer: {
            opening_cash_mxn: number;
            opening_cash_usd: number;
            collected_cash_mxn: number;
            collected_cash_usd: number;
            collected_transfer_mxn: number;
            collected_card_mxn: number;
            collected_check_mxn: number;
            collected_check_usd: number;
            collected_credit_mxn: number;
            removed_total_mxn: number;
            removed_total_usd: number;
            expected_cash_mxn: number;
            expected_cash_usd: number;
            closing_cash_mxn: number | null;
            closing_cash_usd: number | null;
            cash_difference_mxn: number | null;
            cash_difference_usd: number | null;
            closing_denominations: {
                currency: "MXN" | "USD";
                denomination: number;
                bill_count: number;
                amount: number;
            }[] | null;
            outflow_total_mxn: number;
            outflow_total_usd: number;
        };
        usd_exchange_rate: number | null;
        opening_fund: {
            mxn: number;
            usd: number;
            total_in_mxn: number;
        };
        cash_balance: {
            collected_mxn: number;
            collected_usd: number;
            collected_in_mxn: number;
            removed_mxn: number;
            removed_usd: number;
            removed_in_mxn: number;
            outflow_mxn: number;
            outflow_usd: number;
            outflow_in_mxn: number;
            mxn: number;
            usd: number;
            total_in_mxn: number;
        };
        closing_summary: {
            counted_mxn: number;
            counted_usd: number;
            counted_in_mxn: number;
            delivered_mxn: number;
            delivered_usd: number;
            delivered_in_mxn: number;
            difference_in_mxn: number;
        } | null;
        segments: {
            cash_in_total_mxn: number;
            usd_exchange_rate: number | null;
            partial_number: number | null;
            entries: import("../pos-shifts/services/pos-shift-ledger.service").PosLedgerEntry[];
            outflows: import("../pos-shifts/services/pos-shift-ledger.service").PosLedgerOutflow[];
            cash_in_mxn: number;
            cash_in_usd: number;
        }[];
        abonos: import("../pos-shifts/services/pos-shift-ledger.service").PosLedgerEntry[];
        abonos_totals: {
            cash_mxn: number;
            cash_usd: number;
            other_mxn: number;
            total_mxn: number;
        };
        outflows: import("../pos-shifts/services/pos-shift-ledger.service").PosLedgerOutflow[];
        cancellations: import("../pos-shifts/services/pos-shift-ledger.service").PosLedgerCancellation[];
        movements: import("../pos-shifts/services/pos-shift-ledger.service").PosCashMovement[];
        advance_payments: {
            id: string;
            folio: string;
            payment_method: PosSalePaymentMethod;
            payment_method_label: string;
            amount_mxn: number;
            document_total: number;
            amount_pending: number;
            payer_summary: string | null;
        }[];
    }>;
    getAccountsPayable(tenantId: string, filters: QueryAccountsPayableDto): Promise<{
        summary: import("./utils/accounts-payable-currency.util").AccountsPayableCurrencySummary;
        data: AccountsPayableVendorTotals[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    exportAccountsPayableExcel(tenantId: string, filters: QueryAccountsPayableDto): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    getAccountsPayableDetail(tenantId: string, vendorId: string, filters?: QueryAccountsPayableDto): Promise<{
        vendor: {
            id: string;
            name: string;
            razon_social: string | null;
            company_name: string | null;
            credit_limit: number | null;
        };
        credit_balance_mxn: number;
        credit_balance_usd: number;
        orders: {
            id: string;
            folio: string;
            general_status: string;
            payment_status: string;
            payment_currency: string;
            expected_delivery_date: Date;
            amount_pending: number;
            amount_paid: number;
            total: number;
            created_at: Date;
        }[];
    }>;
    getAccountsReceivable(tenantId: string, filters: QueryAccountsReceivableDto): Promise<{
        summary: import("./utils/accounts-receivable-currency.util").AccountsReceivableCurrencySummary;
        data: AccountsReceivableAccountTotals[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    exportAccountsReceivableExcel(tenantId: string, filters: QueryAccountsReceivableDto): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    getAccountsReceivableDetail(tenantId: string, razonSocial: string, fiscalConfigurationId?: string): Promise<{
        razon_social: string;
        fiscal_rfc: string;
        pending_order_count: number;
        pending_order_count_mxn: number;
        pending_order_count_usd: number;
        amount_pending: number;
        amount_pending_mxn: number;
        amount_pending_usd: number;
        orders: {
            id: string;
            folio: string;
            currency: PayableCurrencyCode;
            total: number;
            payment_status: string;
            general_status: string;
            expected_delivery_date: Date;
            created_at: Date;
            customer_display_name: string;
            seller_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
            } | null;
        }[];
    }>;
    private collectAccountsReceivable;
    private creditNoteAppliedByOrder;
    private receivableRazonSocial;
    private receivableExcelSheets;
    private receivableAmbosSheet;
    private collectReceivableDetailLines;
    private loadStampedInvoiceLabels;
    private loadSalesPaymentLabels;
    private isForShippingFlag;
    private posBranchSql;
    private loadPosEnteredOrders;
    private creditCustomerOrderSql;
    private walkInCustomerSql;
    private stampedInvoiceExistsSql;
    private loadSalesOrderPaymentDates;
    private loadLatestSaleInvoiceIds;
    private getStampedInvoiceOrderIds;
    private payablePeriodRange;
    private collectAccountsPayableVendors;
    private resolvePayableExchangeRate;
    private payableExcelSheets;
    private payableAmbosSheet;
    private payableRateBanner;
    private collectPayableDetailLines;
    private ambosDetailSheet;
    private payableVendorLabel;
    private buildPurchaseOrderPaymentSummary;
    private buildPosCollectionsQuery;
    private aggregatePosCollections;
    private applyPosCollectionScope;
    private loadOrderAdvanceDisplay;
    private loadAdvanceCreditRows;
    private calendarDateInRange;
    private calendarDay;
    private advanceRowMatchesSearch;
    private loadSourceQuotationFolios;
    private sourceQuotationFolio;
    private mapPosCollectionRow;
    private mapCollectionBranch;
    private excelSaleKindLabel;
    private excelPaymentMethodLabel;
    private formatPosUserLabel;
    private buildUserName;
    private buildCustomerFields;
}
export {};
