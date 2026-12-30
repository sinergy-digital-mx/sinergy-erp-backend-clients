import { AccountingService } from './accounting.service';
import { AverageCostReportService } from './services/average-cost-report.service';
import { CustomerDebtFlowService } from './services/customer-debt-flow.service';
import { QueryDebtFlowDto } from './dto/query-debt-flow.dto';
import { QueryAccountingBaseDto, QueryAccountsPayableDto, QueryAccountsReceivableDto, QueryPosCollectionsDto, QueryPosTerminalSalesDto } from './dto/query-accounting-base.dto';
import { QueryAverageCostReportDto } from './dto/query-average-cost-report.dto';
import { CreateGlobalInvoiceDto, QueryGlobalInvoiceDto } from './dto/query-global-invoice.dto';
import { GlobalInvoiceService } from './services/global-invoice.service';
export declare class AccountingController {
    private readonly accountingService;
    private readonly debtFlowService;
    private readonly averageCostReportService;
    private readonly globalInvoiceService;
    constructor(accountingService: AccountingService, debtFlowService: CustomerDebtFlowService, averageCostReportService: AverageCostReportService, globalInvoiceService: GlobalInvoiceService);
    getPosSummary(query: QueryAccountingBaseDto, req: any): Promise<{
        filters_applied: {
            billing_branch_id: string;
            period: import("./dto/query-accounting-base.dto").AccountingReportPeriod;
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
                status: import("../../entities/pos/pos-daily-shift-status.enum").PosDailyShiftStatus;
                is_previous_day: boolean;
                partial_shifts_count: number;
            } | null;
        };
    }>;
    getPosTerminalSales(terminalUserId: string, query: QueryPosTerminalSalesDto, req: any): Promise<{
        terminal_user_id: string;
        terminal_name: string;
        filters_applied: {
            billing_branch_id: string;
            period: import("./dto/query-accounting-base.dto").AccountingReportPeriod;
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
    getPosCollections(query: QueryPosCollectionsDto, req: any): Promise<{
        terminal_user_id: string | null;
        terminal_name: string | null;
        filters_applied: {
            billing_branch_id: string;
            period: import("./dto/query-accounting-base.dto").AccountingReportPeriod;
            date_from: string;
            date_to: string;
            date_basis: import("./dto/query-accounting-base.dto").PosCollectionDateBasis;
            customer_type: import("./dto/query-accounting-base.dto").PosCollectionCustomerType;
            payment_method: import("./dto/query-accounting-base.dto").PosCollectionPaymentMethodFilter | null;
            search: string | null;
        };
        summary: {
            orders_collected: number;
            amount_collected: number;
            walk_in_count: number;
            invoiced_count: number;
            by_payment_method: import("./utils/pos-collection-payment-totals.util").PosCollectionPaymentMethodTotals;
        };
        filtered_amount: number;
        data: ({
            customer_company_name: string | null;
            customer_person_name: string | null;
            customer_display_name: string | null;
        } & {
            id: string;
            sales_order_id: string | null;
            is_credit_payment: boolean;
            sale_kind: "cash" | "credit" | "advance";
            document_kind: "sales_order" | "quotation";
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
            billing_branch: {
                id: string | null;
                code: string | null;
                city: string | null;
                label: string | null;
            } | null;
            payment_method: string | null;
            payment_method_label: string;
            payment_breakdown_label: string | null;
            has_stamped_invoice: boolean;
            walk_in_name: string | null;
            walk_in_rfc: string | null;
            for_shipping: boolean;
            is_walk_in: boolean;
            seller_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
            } | null;
            collected_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
            } | null;
            source_quotation_folio: string | null;
        })[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    exportPosCollectionsExcel(query: QueryPosCollectionsDto, req: any, res: any): Promise<void>;
    getPosDailyShifts(query: QueryAccountingBaseDto, req: any): Promise<{
        filters_applied: {
            billing_branch_id: string;
            period: import("./dto/query-accounting-base.dto").AccountingReportPeriod;
            date_from: string;
            date_to: string;
        };
        data: {
            id: string;
            shift_date: string;
            status: import("../../entities/pos/pos-daily-shift-status.enum").PosDailyShiftStatus;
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
    getPosDailyShiftDetail(id: string, req: any): Promise<{
        daily_shift: {
            id: string;
            shift_date: string;
            status: import("../../entities/pos/pos-daily-shift-status.enum").PosDailyShiftStatus;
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
                payment_method: import("../../entities/pos/pos-sale-payment-method.enum").PosSalePaymentMethod;
                payment_method_label: string;
                amount_mxn: number;
                document_total: number;
                amount_pending: number;
                payer_summary: string | null;
            }[];
        };
    }>;
    getAccountsPayable(query: QueryAccountsPayableDto, req: any): Promise<{
        summary: import("./utils/accounts-payable-currency.util").AccountsPayableCurrencySummary;
        data: import("./utils/accounts-payable-currency.util").AccountsPayableVendorTotals[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    exportAccountsPayableExcel(query: QueryAccountsPayableDto, req: any, res: any): Promise<void>;
    getAccountsPayableDetail(vendorId: string, query: QueryAccountsPayableDto, req: any): Promise<{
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
    getAccountsReceivable(query: QueryAccountsReceivableDto, req: any): Promise<{
        summary: import("./utils/accounts-receivable-currency.util").AccountsReceivableCurrencySummary;
        data: import("./utils/accounts-receivable-currency.util").AccountsReceivableAccountTotals[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    exportAccountsReceivableExcel(query: QueryAccountsReceivableDto, req: any, res: any): Promise<void>;
    getAccountsReceivableDetail(razonSocial: string, fiscalConfigurationId: string | undefined, req: any): Promise<{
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
            currency: import("./utils/accounts-payable-currency.util").PayableCurrencyCode;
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
    getAverageCostReport(query: QueryAverageCostReportDto, req: any): Promise<{
        summary: {
            date_from: string;
            date_to: string;
            branch_label: string;
            document_count: number;
            amount: number;
            discount: number;
            tax: number;
            sale_total: number;
            cost_total: number;
            profit: number;
            margin_percent: number | null;
            has_foreign_currency: boolean;
        };
        data: import("./utils/average-cost-report.util").SalesCostReportRow[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    exportAverageCostReportExcel(query: QueryAverageCostReportDto, req: any, res: any): Promise<void>;
    getDebtFlow(query: QueryDebtFlowDto, req: any): Promise<import("./services/customer-debt-flow.service").DebtFlowResponse>;
    exportDebtFlowExcel(query: QueryDebtFlowDto, req: any, res: any): Promise<void>;
    getGlobalInvoices(query: QueryGlobalInvoiceDto, req: any): Promise<import("./services/global-invoice.service").GlobalInvoicePage>;
    createGlobalInvoice(dto: CreateGlobalInvoiceDto, req: any): Promise<import("./services/global-invoice.service").GlobalInvoicePage>;
    cancelGlobalInvoice(id: string, req: any): Promise<import("./services/global-invoice.service").GlobalInvoicePage>;
}
