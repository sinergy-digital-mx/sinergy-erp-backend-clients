import { Repository } from 'typeorm';
import { PosDailyShift } from '../../entities/pos/pos-daily-shift.entity';
import { PosPartialShift } from '../../entities/pos/pos-partial-shift.entity';
import { PosDailyShiftStatus } from '../../entities/pos/pos-daily-shift-status.enum';
import { PosSaleCollection } from '../../entities/pos/pos-sale-collection.entity';
import { PosShiftAbono } from '../../entities/pos/pos-shift-abono.entity';
import { PosCashOutflow } from '../../entities/pos/pos-cash-outflow.entity';
import { PosSalePaymentMethod } from '../../entities/pos/pos-sale-payment-method.enum';
import { User } from '../../entities/users/user.entity';
import { UserBillingBranch } from '../../entities/users/user-billing-branch.entity';
import { SalesOrder } from '../../entities/sales-orders/sales-order.entity';
import { Quotation } from '../../entities/quotations/quotation.entity';
import { SalesOrderPosStage } from '../../entities/sales-orders/sales-order-pos-stage.enum';
import { Customer } from '../../entities/customers/customer.entity';
import { Warehouse } from '../../entities/warehouse/warehouse.entity';
import { OpenDailyShiftDto } from './dto/open-daily-shift.dto';
import { CreatePartialShiftDto } from './dto/create-partial-shift.dto';
import { CreateCashOutflowDto } from './dto/create-cash-outflow.dto';
import { QueryDailyShiftDto } from './dto/query-daily-shift.dto';
import { CloseDailyShiftDto } from './dto/close-daily-shift.dto';
import { CollectPosSaleDto } from './dto/collect-pos-sale.dto';
import { RegisterPosAbonoDto } from './dto/register-pos-abono.dto';
import { ReplacePosSaleCartDto } from './dto/replace-pos-sale-cart.dto';
import { JwtPermissionUser } from '../rbac/utils/jwt-permission.util';
import { PosCajaRecallHub } from './pos-caja-recall.hub';
import { SalesOrderPosReceiptService, PosReceiptResult } from '../sales-orders/services/sales-order-pos-receipt.service';
import { SalesOrderService } from '../sales-orders/services/sales-order.service';
import { PosCardPayment } from './utils/pos-card-payments.util';
import { PosTransferPayment } from './utils/pos-transfer-payments.util';
import { PayerContact } from './utils/pos-payer-contact.util';
import { CustomerCreditService } from '../customers/services/customer-credit.service';
import { AdvanceShiftPaymentService } from './services/advance-shift-payment.service';
import { PosShiftLedgerService } from './services/pos-shift-ledger.service';
import { ExchangeRateService } from '../exchange-rate/exchange-rate.service';
import { QuotationService } from '../quotations/services/quotation.service';
import { AdvanceCfdiService } from '../electronic-invoicing/services/advance-cfdi.service';
import { SendQuotationToCajaDto } from './dto/send-quotation-to-caja.dto';
import { QueryPosFolioQuotationsDto } from './dto/query-pos-folio-quotations.dto';
import { UpdatePosCustomerDto } from './dto/update-pos-customer.dto';
export declare class PosShiftsService {
    private readonly dailyShiftRepo;
    private readonly partialShiftRepo;
    private readonly userRepo;
    private readonly branchAssignmentRepo;
    private readonly salesOrderRepo;
    private readonly quotationRepo;
    private readonly customerRepo;
    private readonly warehouseRepo;
    private readonly collectionRepo;
    private readonly abonoRepo;
    private readonly posReceiptService;
    private readonly salesOrderService;
    private readonly quotationService;
    private readonly advanceCfdi;
    private readonly customerCreditService;
    private readonly advanceShiftPayments;
    private readonly ledger;
    private readonly outflowRepo;
    private readonly exchangeRateService;
    private readonly cajaRecallHub;
    private readonly logger;
    constructor(dailyShiftRepo: Repository<PosDailyShift>, partialShiftRepo: Repository<PosPartialShift>, userRepo: Repository<User>, branchAssignmentRepo: Repository<UserBillingBranch>, salesOrderRepo: Repository<SalesOrder>, quotationRepo: Repository<Quotation>, customerRepo: Repository<Customer>, warehouseRepo: Repository<Warehouse>, collectionRepo: Repository<PosSaleCollection>, abonoRepo: Repository<PosShiftAbono>, posReceiptService: SalesOrderPosReceiptService, salesOrderService: SalesOrderService, quotationService: QuotationService, advanceCfdi: AdvanceCfdiService, customerCreditService: CustomerCreditService, advanceShiftPayments: AdvanceShiftPaymentService, ledger: PosShiftLedgerService, outflowRepo: Repository<PosCashOutflow>, exchangeRateService: ExchangeRateService, cajaRecallHub: PosCajaRecallHub);
    notifyCajaArrived(notice: {
        tenantId: string;
        branchId?: string | null;
        id: string;
        kind: 'sale' | 'advance';
        folio?: string | null;
    }): void;
    validateSellerCode(tenantId: string, terminalUserId: string, code: number, billingBranchId?: string): Promise<{
        seller: {
            id: string;
            first_name: string;
            last_name: string;
            email: string | null;
            pos_user_code: number | null;
        };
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
        };
        daily_shift: {
            id: string;
            shift_date: string;
            status: PosDailyShiftStatus;
            opening_cash_mxn: number;
            opening_cash_usd: number;
        } | null;
        requires_daily_shift: boolean;
        pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
    }>;
    validateCashierCode(tenantId: string, terminalUserId: string, code: number, billingBranchId?: string): Promise<{
        cashier: {
            id: string;
            first_name: string;
            last_name: string;
            email: string | null;
            pos_user_code: number | null;
        };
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
        };
        daily_shift: {
            id: string;
            shift_date: string;
            status: PosDailyShiftStatus;
            opening_cash_mxn: number;
            opening_cash_usd: number;
        } | null;
    }>;
    resolveCollectingUser(tenantId: string, terminalUserId: string, operatorUserId?: string | null): Promise<User>;
    getCurrentDailyShift(tenantId: string, terminalUserId: string, billingBranchId?: string): Promise<PosDailyShift | null>;
    getCurrentDailyShiftResponse(tenantId: string, terminalUserId: string, billingBranchId?: string): Promise<{
        daily_shift: {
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
                entries: import("./services/pos-shift-ledger.service").PosLedgerEntry[];
                outflows: import("./services/pos-shift-ledger.service").PosLedgerOutflow[];
                cash_in_mxn: number;
                cash_in_usd: number;
            }[];
            abonos: import("./services/pos-shift-ledger.service").PosLedgerEntry[];
            abonos_totals: {
                cash_mxn: number;
                cash_usd: number;
                other_mxn: number;
                total_mxn: number;
            };
            outflows: import("./services/pos-shift-ledger.service").PosLedgerOutflow[];
            cancellations: import("./services/pos-shift-ledger.service").PosLedgerCancellation[];
            movements: import("./services/pos-shift-ledger.service").PosCashMovement[];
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
        } | null;
        requires_previous_close: boolean;
        unclosed_shift_alert: import("./utils/unclosed-shift-alert").UnclosedShiftAlert | null;
        usd_exchange_rate: number | null;
        usd_exchange_rate_date: string | null;
    }>;
    private resolveUsdExchangeRate;
    resolveOpenDailyShiftId(tenantId: string, terminalUserId: string, billingBranchId?: string): Promise<string>;
    resolveBranchCajaShift(tenantId: string, billingBranchId: string): Promise<{
        shift: PosDailyShift | null;
        queued: boolean;
    }>;
    isDirectSale(tenantId: string, billingBranchId?: string | null): Promise<boolean>;
    private autoOpenDirectSaleShift;
    getBranchOpenDailyShift(tenantId: string, billingBranchId: string): Promise<PosDailyShift | null>;
    private buildOpenShiftConflictMessage;
    openDailyShift(tenantId: string, terminalUserId: string, dto: OpenDailyShiftDto): Promise<{
        shift: {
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
                entries: import("./services/pos-shift-ledger.service").PosLedgerEntry[];
                outflows: import("./services/pos-shift-ledger.service").PosLedgerOutflow[];
                cash_in_mxn: number;
                cash_in_usd: number;
            }[];
            abonos: import("./services/pos-shift-ledger.service").PosLedgerEntry[];
            abonos_totals: {
                cash_mxn: number;
                cash_usd: number;
                other_mxn: number;
                total_mxn: number;
            };
            outflows: import("./services/pos-shift-ledger.service").PosLedgerOutflow[];
            cancellations: import("./services/pos-shift-ledger.service").PosLedgerCancellation[];
            movements: import("./services/pos-shift-ledger.service").PosCashMovement[];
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
        };
        queued_sales_assigned: number;
    }>;
    findDailyShiftById(id: string, tenantId: string): Promise<{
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
            entries: import("./services/pos-shift-ledger.service").PosLedgerEntry[];
            outflows: import("./services/pos-shift-ledger.service").PosLedgerOutflow[];
            cash_in_mxn: number;
            cash_in_usd: number;
        }[];
        abonos: import("./services/pos-shift-ledger.service").PosLedgerEntry[];
        abonos_totals: {
            cash_mxn: number;
            cash_usd: number;
            other_mxn: number;
            total_mxn: number;
        };
        outflows: import("./services/pos-shift-ledger.service").PosLedgerOutflow[];
        cancellations: import("./services/pos-shift-ledger.service").PosLedgerCancellation[];
        movements: import("./services/pos-shift-ledger.service").PosCashMovement[];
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
    getDailyShiftTicket(id: string, tenantId: string, partialNumber?: number): Promise<{
        escpos_base64: string;
        print_mode: "raw_escpos_base64";
    }>;
    findDailyShifts(tenantId: string, query: QueryDailyShiftDto): Promise<{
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
            entries: import("./services/pos-shift-ledger.service").PosLedgerEntry[];
            outflows: import("./services/pos-shift-ledger.service").PosLedgerOutflow[];
            cash_in_mxn: number;
            cash_in_usd: number;
        }[];
        abonos: import("./services/pos-shift-ledger.service").PosLedgerEntry[];
        abonos_totals: {
            cash_mxn: number;
            cash_usd: number;
            other_mxn: number;
            total_mxn: number;
        };
        outflows: import("./services/pos-shift-ledger.service").PosLedgerOutflow[];
        cancellations: import("./services/pos-shift-ledger.service").PosLedgerCancellation[];
        movements: import("./services/pos-shift-ledger.service").PosCashMovement[];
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
    }[]>;
    createPartialShift(tenantId: string, terminalUserId: string, dailyShiftId: string, dto: CreatePartialShiftDto): Promise<{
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
    }>;
    closeDailyShift(tenantId: string, terminalUserId: string, dailyShiftId: string, dto: CloseDailyShiftDto): Promise<{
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
            entries: import("./services/pos-shift-ledger.service").PosLedgerEntry[];
            outflows: import("./services/pos-shift-ledger.service").PosLedgerOutflow[];
            cash_in_mxn: number;
            cash_in_usd: number;
        }[];
        abonos: import("./services/pos-shift-ledger.service").PosLedgerEntry[];
        abonos_totals: {
            cash_mxn: number;
            cash_usd: number;
            other_mxn: number;
            total_mxn: number;
        };
        outflows: import("./services/pos-shift-ledger.service").PosLedgerOutflow[];
        cancellations: import("./services/pos-shift-ledger.service").PosLedgerCancellation[];
        movements: import("./services/pos-shift-ledger.service").PosCashMovement[];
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
    resolvePosSaleContext(tenantId: string, terminalUserId: string, sellerUserId: string, dailyShiftId?: string, billingBranchId?: string): Promise<{
        shift: PosDailyShift;
        terminalUser: User;
        queued: boolean;
    } | {
        shift: null;
        terminalUser: User;
        queued: boolean;
    }>;
    assertPosWarehouseForTerminal(tenantId: string, terminalUserId: string, warehouseId: string, billingBranchId?: string): Promise<void>;
    assertOpenShiftForSale(tenantId: string, terminalUserId: string, sellerUserId: string, dailyShiftId?: string): Promise<{
        shift: PosDailyShift;
        terminalUser: User;
    }>;
    resolveWalkInCustomerId(tenantId: string): Promise<number>;
    getPendingSales(tenantId: string, terminalUserId: string, billingBranchId?: string): Promise<({
        kind: string;
        id: string;
        folio: string;
        quotation_folio: string | null;
        advance_collected: boolean;
        total: number;
        subtotal: number;
        discount_total: number;
        iva_total: number;
        ieps_total: number;
        global_discount_amount: number;
        lines: {
            product_name: string;
            product_sku: string;
            quantity: number;
            uom_name: string;
            unit_price: number;
            discount_percentage: number;
            line_total: number;
        }[];
        currency: string;
        exchange_rate: number | null;
        amount_pending: number;
        created_at: Date;
        updated_at: Date;
        notes: string | null;
        walk_in_name: string | null;
        walk_in_rfc: string | null;
        for_shipping: boolean;
        fiscal_configuration_id: string;
        customer: {
            id: number;
            name: string;
            lastname: string;
            company_name: string;
            fiscal_razon_social: string;
            display_name: string | null;
            is_walk_in: boolean;
            credit_enabled: boolean;
        } | null;
        caja_open: boolean;
        seller_user: {
            id: string;
            first_name: string;
            last_name: string;
            pos_user_code: number | null;
        } | null;
        terminal_user: {
            id: string;
            first_name: string;
            last_name: string;
            pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
        } | null;
    } | {
        kind: string;
        id: string;
        folio: string;
        quotation_folio: null;
        total: number;
        subtotal: number;
        discount_total: number;
        iva_total: number;
        ieps_total: number;
        global_discount_amount: number;
        lines: {
            product_name: string;
            product_sku: string;
            quantity: number;
            uom_name: string;
            unit_price: number;
            discount_percentage: number;
            line_total: number;
        }[];
        amount_pending: number;
        advance_uso_cfdi: string;
        advance_metodo_pago: "PUE" | "PPD";
        created_at: Date;
        updated_at: Date;
        notes: string | null;
        walk_in_name: string | null;
        walk_in_rfc: null;
        fiscal_configuration_id: string;
        customer: {
            id: number;
            name: string;
            lastname: string;
            company_name: string;
            fiscal_razon_social: string;
            display_name: string | null;
            is_walk_in: boolean;
            credit_enabled: boolean;
        } | null;
        seller_user: {
            id: string;
            first_name: string;
            last_name: string;
            pos_user_code: number | null;
        } | null;
        terminal_user: null;
        caja_open: boolean;
    })[]>;
    getSalesAwaitingCaja(tenantId: string, terminalUserId: string, billingBranchId?: string): Promise<({
        kind: string;
        id: string;
        folio: string;
        quotation_folio: string | null;
        advance_collected: boolean;
        total: number;
        subtotal: number;
        discount_total: number;
        iva_total: number;
        ieps_total: number;
        global_discount_amount: number;
        lines: {
            product_name: string;
            product_sku: string;
            quantity: number;
            uom_name: string;
            unit_price: number;
            discount_percentage: number;
            line_total: number;
        }[];
        currency: string;
        exchange_rate: number | null;
        amount_pending: number;
        created_at: Date;
        updated_at: Date;
        notes: string | null;
        walk_in_name: string | null;
        walk_in_rfc: string | null;
        for_shipping: boolean;
        fiscal_configuration_id: string;
        customer: {
            id: number;
            name: string;
            lastname: string;
            company_name: string;
            fiscal_razon_social: string;
            display_name: string | null;
            is_walk_in: boolean;
            credit_enabled: boolean;
        } | null;
        caja_open: boolean;
        seller_user: {
            id: string;
            first_name: string;
            last_name: string;
            pos_user_code: number | null;
        } | null;
        terminal_user: {
            id: string;
            first_name: string;
            last_name: string;
            pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
        } | null;
    } | {
        kind: string;
        id: string;
        folio: string;
        quotation_folio: null;
        total: number;
        subtotal: number;
        discount_total: number;
        iva_total: number;
        ieps_total: number;
        global_discount_amount: number;
        lines: {
            product_name: string;
            product_sku: string;
            quantity: number;
            uom_name: string;
            unit_price: number;
            discount_percentage: number;
            line_total: number;
        }[];
        amount_pending: number;
        advance_uso_cfdi: string;
        advance_metodo_pago: "PUE" | "PPD";
        created_at: Date;
        updated_at: Date;
        notes: string | null;
        walk_in_name: string | null;
        walk_in_rfc: null;
        fiscal_configuration_id: string;
        customer: {
            id: number;
            name: string;
            lastname: string;
            company_name: string;
            fiscal_razon_social: string;
            display_name: string | null;
            is_walk_in: boolean;
            credit_enabled: boolean;
        } | null;
        seller_user: {
            id: string;
            first_name: string;
            last_name: string;
            pos_user_code: number | null;
        } | null;
        terminal_user: null;
        caja_open: boolean;
    })[]>;
    private mapCajaLines;
    private listPendingCajaTickets;
    private listPendingAdvanceQuotations;
    getCollectedSales(tenantId: string, terminalUserId: string, dailyShiftId?: string, billingBranchId?: string): Promise<{
        daily_shift: null;
        collected_sales: never[];
        summary: {
            count: number;
            total_mxn: number;
            cash_mxn: number;
            cash_usd: number;
            transfer_mxn: number;
            card_mxn: number;
            check_mxn: number;
            check_usd: number;
            credit_mxn: number;
        };
    } | {
        daily_shift: {
            id: string;
            shift_date: string;
            status: PosDailyShiftStatus;
            opening_cash_mxn: number;
            opening_cash_usd: number;
        };
        collected_sales: {
            collection_id: string;
            collected_at: Date;
            payment: {
                id: string;
                sales_order_id: string;
                pos_daily_shift_id: string;
                customer_id: number;
                customer: {
                    id: number;
                    name: string;
                    lastname: string;
                    company_name: string;
                    fiscal_razon_social: string;
                    display_name: string | null;
                    is_walk_in: boolean;
                } | null;
                payment_method: PosSalePaymentMethod;
                order_total_mxn: number;
                amount_cash_mxn: number;
                amount_cash_usd: number;
                usd_exchange_rate: number | null;
                amount_transfer_mxn: number;
                transfer_reference: string | null;
                transfer_payments: PosTransferPayment[];
                transfer_payer_name: string | null;
                transfer_payer_business_name: string | null;
                amount_card_mxn: number;
                amount_credit_mxn: number;
                amount_check_mxn: number;
                amount_check_usd: number;
                check_reference: string | null;
                check_payer_name: string | null;
                check_payer_phone: string | null;
                card_reference: string | null;
                card_kind: "credit" | "debit" | null;
                card_payer_name: string | null;
                card_payer_phone: string | null;
                card_payments: PosCardPayment[];
                received_cash_mxn: number;
                received_cash_usd: number;
                change_cash_mxn: number;
                change_cash_usd: number;
                collected_by_user_id: string;
                collected_by_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                    pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
                notes: string | null;
                collected_at: Date;
                created_at: Date;
            };
            sales_order: {
                id: string;
                folio: string;
                total: number;
                subtotal: number;
                created_at: Date;
                walk_in_name: string | null;
                walk_in_rfc: string | null;
                for_shipping: boolean;
                seller_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_code: number | null;
                } | null;
                terminal_user: {
                    id: string;
                    first_name: string;
                    last_name: string;
                    pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
                } | null;
            } | null;
            customer: {
                id: number;
                name: string;
                lastname: string;
                company_name: string;
                fiscal_razon_social: string;
                is_walk_in: boolean;
            } | null;
            collected_by_user: {
                id: string;
                first_name: string;
                last_name: string;
            } | null;
        }[];
        summary: {
            count: number;
            total_mxn: number;
            cash_mxn: number;
            cash_usd: number;
            transfer_mxn: number;
            card_mxn: number;
            check_mxn: number;
            check_usd: number;
            credit_mxn: number;
        };
    }>;
    directCollectSale(tenantId: string, userId: string, salesOrderId: string, billingBranchId?: string): Promise<{
        message: string;
        collection: {
            id: string;
            sales_order_id: string;
            pos_daily_shift_id: string;
            customer_id: number;
            customer: {
                id: number;
                name: string;
                lastname: string;
                company_name: string;
                fiscal_razon_social: string;
                display_name: string | null;
                is_walk_in: boolean;
            } | null;
            payment_method: PosSalePaymentMethod;
            order_total_mxn: number;
            amount_cash_mxn: number;
            amount_cash_usd: number;
            usd_exchange_rate: number | null;
            amount_transfer_mxn: number;
            transfer_reference: string | null;
            transfer_payments: PosTransferPayment[];
            transfer_payer_name: string | null;
            transfer_payer_business_name: string | null;
            amount_card_mxn: number;
            amount_credit_mxn: number;
            amount_check_mxn: number;
            amount_check_usd: number;
            check_reference: string | null;
            check_payer_name: string | null;
            check_payer_phone: string | null;
            card_reference: string | null;
            card_kind: "credit" | "debit" | null;
            card_payer_name: string | null;
            card_payer_phone: string | null;
            card_payments: PosCardPayment[];
            received_cash_mxn: number;
            received_cash_usd: number;
            change_cash_mxn: number;
            change_cash_usd: number;
            collected_by_user_id: string;
            collected_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            notes: string | null;
            collected_at: Date;
            created_at: Date;
        };
        receipt: PosReceiptResult | null;
        receipt_error: string | null;
        invoice: {
            requested: boolean;
            fiscal_ready: boolean;
            fiscal_missing_fields: ("fiscal_postal_code" | "fiscal_razon_social" | "fiscal_rfc")[];
            stamp_path: string | null;
        };
        sales_order: {
            id: string;
            folio: string;
            payment_status: string;
            is_credit: boolean;
            invoice_requested: boolean;
            collected_by_user_id: string;
            customer_id: number;
            customer: {
                id: number;
                name: string;
                lastname: string;
                company_name: string;
                fiscal_razon_social: string;
                display_name: string | null;
                is_walk_in: boolean;
            } | null;
            pos_daily_shift_id: string;
            total: number;
            currency: "MXN" | "USD";
            exchange_rate: number | null;
            amount_collected: number;
            amount_on_credit: number;
        };
    }>;
    collectSale(tenantId: string, cobranzaUserId: string, salesOrderId: string, dto: CollectPosSaleDto, options?: {
        directSale?: boolean;
    }): Promise<{
        message: string;
        collection: {
            id: string;
            sales_order_id: string;
            pos_daily_shift_id: string;
            customer_id: number;
            customer: {
                id: number;
                name: string;
                lastname: string;
                company_name: string;
                fiscal_razon_social: string;
                display_name: string | null;
                is_walk_in: boolean;
            } | null;
            payment_method: PosSalePaymentMethod;
            order_total_mxn: number;
            amount_cash_mxn: number;
            amount_cash_usd: number;
            usd_exchange_rate: number | null;
            amount_transfer_mxn: number;
            transfer_reference: string | null;
            transfer_payments: PosTransferPayment[];
            transfer_payer_name: string | null;
            transfer_payer_business_name: string | null;
            amount_card_mxn: number;
            amount_credit_mxn: number;
            amount_check_mxn: number;
            amount_check_usd: number;
            check_reference: string | null;
            check_payer_name: string | null;
            check_payer_phone: string | null;
            card_reference: string | null;
            card_kind: "credit" | "debit" | null;
            card_payer_name: string | null;
            card_payer_phone: string | null;
            card_payments: PosCardPayment[];
            received_cash_mxn: number;
            received_cash_usd: number;
            change_cash_mxn: number;
            change_cash_usd: number;
            collected_by_user_id: string;
            collected_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            notes: string | null;
            collected_at: Date;
            created_at: Date;
        };
        receipt: PosReceiptResult | null;
        receipt_error: string | null;
        invoice: {
            requested: boolean;
            fiscal_ready: boolean;
            fiscal_missing_fields: ("fiscal_postal_code" | "fiscal_razon_social" | "fiscal_rfc")[];
            stamp_path: string | null;
        };
        sales_order: {
            id: string;
            folio: string;
            payment_status: string;
            is_credit: boolean;
            invoice_requested: boolean;
            collected_by_user_id: string;
            customer_id: number;
            customer: {
                id: number;
                name: string;
                lastname: string;
                company_name: string;
                fiscal_razon_social: string;
                display_name: string | null;
                is_walk_in: boolean;
            } | null;
            pos_daily_shift_id: string;
            total: number;
            currency: "MXN" | "USD";
            exchange_rate: number | null;
            amount_collected: number;
            amount_on_credit: number;
        };
    }>;
    private assignQueuedSalesToShift;
    private applySalesOrderBranchScopeSql;
    private applySalesOrderBranchScope;
    private bindSalesOrderBranch;
    private uncollectedSaleSql;
    private requireSellerUser;
    private resolveCollectionCustomerId;
    normalizeCollectPayment(tenantId: string, dto: CollectPosSaleDto, orderTotal: number): Promise<{
        amountCashMxn: number;
        amountCashUsd: number;
        usdExchangeRate: number | null;
        amountTransferMxn: number;
        transferReference: string | null;
        transferPayments: PosTransferPayment[];
        amountCardMxn: number;
        amountCheckMxn: number;
        amountCheckUsd: number;
        checkReference: string | null;
        amountCreditMxn: number;
        cardReference: string | null;
        cardPayments: PosCardPayment[];
        receivedCashMxn: number;
        receivedCashUsd: number;
        changeCashMxn: number;
        changeCashUsd: number;
        payer: PayerContact;
    }>;
    private validateAndNormalizePayment;
    assertTransferReferencesAreNew(tenantId: string, payments: PosTransferPayment[], salesOrderId?: string): Promise<void>;
    private assertPaymentMethodShape;
    private assertCustomerCanUseCredit;
    private exchangeRateByOrderMoment;
    private exchangeRateForOrderDate;
    private creditDocumentExchangeRate;
    private creditExchangeRateToStore;
    private mapCollectedSaleRow;
    private buildCollectedSalesSummary;
    getSaleReceipt(tenantId: string, salesOrderId: string, userId: string): Promise<{
        receipt: PosReceiptResult;
    }>;
    getSaleReceiptRaw(tenantId: string, salesOrderId: string, res: any): Promise<void>;
    getSaleCollection(tenantId: string, salesOrderId: string): Promise<{
        collection: {
            id: string;
            sales_order_id: string;
            pos_daily_shift_id: string;
            customer_id: number;
            customer: {
                id: number;
                name: string;
                lastname: string;
                company_name: string;
                fiscal_razon_social: string;
                display_name: string | null;
                is_walk_in: boolean;
            } | null;
            payment_method: PosSalePaymentMethod;
            order_total_mxn: number;
            amount_cash_mxn: number;
            amount_cash_usd: number;
            usd_exchange_rate: number | null;
            amount_transfer_mxn: number;
            transfer_reference: string | null;
            transfer_payments: PosTransferPayment[];
            transfer_payer_name: string | null;
            transfer_payer_business_name: string | null;
            amount_card_mxn: number;
            amount_credit_mxn: number;
            amount_check_mxn: number;
            amount_check_usd: number;
            check_reference: string | null;
            check_payer_name: string | null;
            check_payer_phone: string | null;
            card_reference: string | null;
            card_kind: "credit" | "debit" | null;
            card_payer_name: string | null;
            card_payer_phone: string | null;
            card_payments: PosCardPayment[];
            received_cash_mxn: number;
            received_cash_usd: number;
            change_cash_mxn: number;
            change_cash_usd: number;
            collected_by_user_id: string;
            collected_by_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            notes: string | null;
            collected_at: Date;
            created_at: Date;
        };
    }>;
    returnSaleToVentas(tenantId: string, terminalUserId: string, salesOrderId: string): Promise<{
        message: string;
        sales_order: {
            kind: "sale";
            id: string;
            folio: string;
            total: number;
            subtotal: number;
            created_at: Date;
            updated_at: Date;
            general_status: string;
            payment_status: string;
            pos_stage: SalesOrderPosStage | null;
            notes: string | null;
            walk_in_name: string | null;
            walk_in_rfc: string | null;
            for_shipping: boolean;
            fiscal_configuration_id: string;
            customer: {
                id: number;
                name: string;
                lastname: string;
                company_name: string;
                fiscal_razon_social: string;
                display_name: string | null;
                is_walk_in: boolean;
            } | null;
            seller_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
            } | null;
        };
    }>;
    returnQuotationToVentas(tenantId: string, terminalUserId: string, quotationId: string): Promise<{
        message: string;
        quotation: {
            kind: string;
            id: string;
            folio: string;
            total: number;
            subtotal: number;
            amount_pending: number;
            walk_in_name: string | null;
            advance_uso_cfdi: string;
            advance_metodo_pago: "PUE" | "PPD";
            created_at: Date;
            updated_at: Date;
            general_status: string;
            pos_stage: SalesOrderPosStage | null;
            notes: string | null;
            fiscal_configuration_id: string;
            customer: {
                id: number;
                name: string;
                lastname: string;
                company_name: string;
                fiscal_razon_social: string;
                display_name: string | null;
                is_walk_in: boolean;
            } | null;
            seller_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
            } | null;
        };
    }>;
    recallSaleFromCaja(tenantId: string, terminalUserId: string, salesOrderId: string, sellerUserId?: string): Promise<{
        message: string;
        caja_was_open: boolean;
        recalled_by_name: string;
        sales_order: {
            kind: "sale";
            id: string;
            folio: string;
            total: number;
            subtotal: number;
            created_at: Date;
            updated_at: Date;
            general_status: string;
            payment_status: string;
            pos_stage: SalesOrderPosStage | null;
            notes: string | null;
            walk_in_name: string | null;
            walk_in_rfc: string | null;
            for_shipping: boolean;
            fiscal_configuration_id: string;
            customer: {
                id: number;
                name: string;
                lastname: string;
                company_name: string;
                fiscal_razon_social: string;
                display_name: string | null;
                is_walk_in: boolean;
            } | null;
            seller_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
            } | null;
        };
    }>;
    recallQuotationFromCaja(tenantId: string, terminalUserId: string, quotationId: string, sellerUserId?: string): Promise<{
        message: string;
        caja_was_open: boolean;
        recalled_by_name: string;
        quotation: {
            kind: string;
            id: string;
            folio: string;
            total: number;
            subtotal: number;
            amount_pending: number;
            walk_in_name: string | null;
            advance_uso_cfdi: string;
            advance_metodo_pago: "PUE" | "PPD";
            created_at: Date;
            updated_at: Date;
            general_status: string;
            pos_stage: SalesOrderPosStage | null;
            notes: string | null;
            fiscal_configuration_id: string;
            customer: {
                id: number;
                name: string;
                lastname: string;
                company_name: string;
                fiscal_razon_social: string;
                display_name: string | null;
                is_walk_in: boolean;
            } | null;
            seller_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
            } | null;
        };
    }>;
    touchSaleCajaPresence(tenantId: string, terminalUserId: string, salesOrderId: string): Promise<{
        in_caja: boolean;
        reason: string;
        recalled_by_name: string | null;
        message: string;
    } | {
        in_caja: boolean;
        reason: null;
        message: null;
        recalled_by_name?: undefined;
    }>;
    releaseSaleCajaPresence(tenantId: string, terminalUserId: string, salesOrderId: string): Promise<{
        released: boolean;
    }>;
    touchQuotationCajaPresence(tenantId: string, terminalUserId: string, quotationId: string): Promise<{
        in_caja: boolean;
        reason: string;
        recalled_by_name: string | null;
        message: string;
    } | {
        in_caja: boolean;
        reason: null;
        message: null;
        recalled_by_name?: undefined;
    }>;
    releaseQuotationCajaPresence(tenantId: string, terminalUserId: string, quotationId: string): Promise<{
        released: boolean;
    }>;
    resolveUserBranchId(tenantId: string, userId: string, requested?: string): Promise<string>;
    cancelPendingQuotation(tenantId: string, userId: string, quotationId: string): Promise<{
        cancelled: boolean;
        folio: string;
        advance: boolean;
    }>;
    cancelPendingSale(tenantId: string, userId: string, salesOrderId: string): Promise<{
        cancelled: boolean;
        folio: string;
        advance: boolean;
    }>;
    updateSaleCustomer(tenantId: string, terminalUserId: string, salesOrderId: string, dto: UpdatePosCustomerDto): Promise<{
        message: string;
        customer_id: number;
        customer: {
            id: number;
            name: string;
            lastname: string;
            company_name: string;
            fiscal_razon_social: string;
            display_name: string | null;
            is_walk_in: boolean;
        } | null;
        walk_in_name: string | null;
        walk_in_rfc: string | null;
    }>;
    updateQuotationCustomer(tenantId: string, terminalUserId: string, quotationId: string, dto: UpdatePosCustomerDto): Promise<{
        message: string;
        customer_id: number;
        customer: {
            id: number;
            name: string;
            lastname: string;
            company_name: string;
            fiscal_razon_social: string;
            display_name: string | null;
            is_walk_in: boolean;
        } | null;
    }>;
    listFolioQuotations(tenantId: string, terminalUserId: string, query: QueryPosFolioQuotationsDto): Promise<{
        data: {
            converted_sales_order_folio: string | null;
            advance_collected: boolean;
            seller_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            assigned_seller_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            terminal_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
                pos_user_type: import("../../entities/users/pos-user-type.enum").PosUserType | null;
            } | null;
            razon_social: string;
            sucursal: string | null;
            expires_at: string | null;
            quotation_expiration_days: number | null;
            fiscal_configuration: {
                id: string;
                razon_social: string;
                rfc: string;
            } | null;
            billing_branch_id: string | null;
            billing_branch: {
                id: string;
                code: string;
                address: string;
                city: string;
                state: string;
                country: string;
                postal_code: string;
            } | null;
            id: string;
            tenant: import("../rbac").RBACTenant;
            tenant_id: string;
            folio: string;
            fiscal_configuration_id: string;
            warehouse_id: string | null;
            customer: Customer;
            customer_id: number;
            expected_delivery_date: Date;
            quotation_type: string;
            fiscal_razon_social: string | null;
            walk_in_name: string | null;
            general_status: string;
            notes: string | null;
            subtotal: number;
            iva_total: number;
            ieps_total: number;
            discount_total: number;
            global_discount: import("../../entities/global-discounts/global-discount.entity").GlobalDiscount | null;
            global_discount_id: string | null;
            global_discount_amount: number;
            total: number;
            advance_requested_total: number | null;
            advance_uso_cfdi: string | null;
            advance_metodo_pago: "PUE" | "PPD" | null;
            advance_case: "unknown" | "products" | null;
            advance_stamp_environment: "demo" | "production" | null;
            pos_stage: SalesOrderPosStage | null;
            pos_caja_opened_at: Date | null;
            pos_caja_opened_by: string | null;
            created_by: string;
            terminal_user_id: string | null;
            seller_user_id: string | null;
            assigned_seller_user_id: string | null;
            converted_to_sales_order_id: string | null;
            created_at: Date;
            updated_by: string;
            updated_at: Date;
            line_items: import("../../entities/quotations").QuotationDetail[];
        }[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    getSalesInProgress(tenantId: string, terminalUserId: string, billingBranchId?: string): Promise<({
        advance_collected?: boolean | undefined;
        quotation_id?: string | undefined;
        quotation_folio?: string | undefined;
        amount_pending?: number | undefined;
        advance_stamp_environment?: "production" | "demo" | null | undefined;
        customer_id: number;
        global_discount_id: string | null;
        global_discount: {
            id: string;
            name: string;
            discount_type: import("../../entities/global-discounts/global-discount.entity").GlobalDiscountType;
            value: number;
            is_active: boolean;
        } | null;
        line_items: {
            id: string;
            product_id: string;
            product_name: string;
            product_sku: string;
            product_uom_id: string;
            uom_id: string;
            uom_name: string;
            quantity: number;
            measure: number | null;
            freight_list_id: string | null;
            unit_price: number;
            iva_percentage: number;
            ieps_percentage: number;
            discount_percentage: number;
            product_discount_id: string | null;
            selected_discount: {
                id: string;
                name: string;
                discount_type: import("../../entities/products").ProductDiscountType;
                value: number;
                product_uom_id: string | null;
            } | null;
        }[];
        kind: "sale";
        id: string;
        folio: string;
        total: number;
        subtotal: number;
        created_at: Date;
        updated_at: Date;
        general_status: string;
        payment_status: string;
        pos_stage: SalesOrderPosStage | null;
        notes: string | null;
        walk_in_name: string | null;
        walk_in_rfc: string | null;
        for_shipping: boolean;
        fiscal_configuration_id: string;
        customer: {
            id: number;
            name: string;
            lastname: string;
            company_name: string;
            fiscal_razon_social: string;
            display_name: string | null;
            is_walk_in: boolean;
        } | null;
        seller_user: {
            id: string;
            first_name: string;
            last_name: string;
            pos_user_code: number | null;
        } | null;
    } | {
        customer_id: number;
        global_discount_id: string | null;
        global_discount: {
            id: string;
            name: string;
            discount_type: import("../../entities/global-discounts/global-discount.entity").GlobalDiscountType;
            value: number;
            is_active: boolean;
        } | null;
        line_items: {
            id: string;
            product_id: string;
            product_name: string;
            product_sku: string;
            product_uom_id: string;
            uom_id: string;
            uom_name: string;
            quantity: number;
            measure: number | null;
            freight_list_id: string | null;
            unit_price: number;
            iva_percentage: number;
            ieps_percentage: number;
            discount_percentage: number;
            product_discount_id: string | null;
            selected_discount: {
                id: string;
                name: string;
                discount_type: import("../../entities/products").ProductDiscountType;
                value: number;
                product_uom_id: string | null;
            } | null;
        }[];
        kind: string;
        id: string;
        folio: string;
        total: number;
        subtotal: number;
        amount_pending: number;
        walk_in_name: string | null;
        advance_uso_cfdi: string;
        advance_metodo_pago: "PUE" | "PPD";
        created_at: Date;
        updated_at: Date;
        general_status: string;
        pos_stage: SalesOrderPosStage | null;
        notes: string | null;
        fiscal_configuration_id: string;
        customer: {
            id: number;
            name: string;
            lastname: string;
            company_name: string;
            fiscal_razon_social: string;
            display_name: string | null;
            is_walk_in: boolean;
        } | null;
        seller_user: {
            id: string;
            first_name: string;
            last_name: string;
            pos_user_code: number | null;
        } | null;
    })[]>;
    private advanceContextForOrders;
    private listCollectedAdvanceQuotations;
    private listQuotationTicketsInVentas;
    replaceSaleCart(tenantId: string, terminalUserId: string, salesOrderId: string, dto: ReplacePosSaleCartDto, actor?: JwtPermissionUser): Promise<{
        customer_id: number;
        global_discount_id: string | null;
        global_discount: {
            id: string;
            name: string;
            discount_type: import("../../entities/global-discounts/global-discount.entity").GlobalDiscountType;
            value: number;
            is_active: boolean;
        } | null;
        line_items: {
            id: string;
            product_id: string;
            product_name: string;
            product_sku: string;
            product_uom_id: string;
            uom_id: string;
            uom_name: string;
            quantity: number;
            measure: number | null;
            freight_list_id: string | null;
            unit_price: number;
            iva_percentage: number;
            ieps_percentage: number;
            discount_percentage: number;
            product_discount_id: string | null;
            selected_discount: {
                id: string;
                name: string;
                discount_type: import("../../entities/products").ProductDiscountType;
                value: number;
                product_uom_id: string | null;
            } | null;
        }[];
        kind: "sale";
        id: string;
        folio: string;
        total: number;
        subtotal: number;
        created_at: Date;
        updated_at: Date;
        general_status: string;
        payment_status: string;
        pos_stage: SalesOrderPosStage | null;
        notes: string | null;
        walk_in_name: string | null;
        walk_in_rfc: string | null;
        for_shipping: boolean;
        fiscal_configuration_id: string;
        customer: {
            id: number;
            name: string;
            lastname: string;
            company_name: string;
            fiscal_razon_social: string;
            display_name: string | null;
            is_walk_in: boolean;
        } | null;
        seller_user: {
            id: string;
            first_name: string;
            last_name: string;
            pos_user_code: number | null;
        } | null;
    }>;
    sendSaleToCaja(tenantId: string, terminalUserId: string, salesOrderId: string): Promise<{
        message: string;
        sales_order: {
            kind: "sale";
            id: string;
            folio: string;
            total: number;
            subtotal: number;
            created_at: Date;
            updated_at: Date;
            general_status: string;
            payment_status: string;
            pos_stage: SalesOrderPosStage | null;
            notes: string | null;
            walk_in_name: string | null;
            walk_in_rfc: string | null;
            for_shipping: boolean;
            fiscal_configuration_id: string;
            customer: {
                id: number;
                name: string;
                lastname: string;
                company_name: string;
                fiscal_razon_social: string;
                display_name: string | null;
                is_walk_in: boolean;
            } | null;
            seller_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
            } | null;
        };
    }>;
    private releaseConvertedAdvanceSale;
    sendQuotationToCaja(tenantId: string, terminalUserId: string, quotationId: string, dto?: SendQuotationToCajaDto, actor?: JwtPermissionUser): Promise<{
        message: string;
        quotation: {
            kind: string;
            id: string;
            folio: string;
            total: number;
            subtotal: number;
            amount_pending: number;
            walk_in_name: string | null;
            advance_uso_cfdi: string;
            advance_metodo_pago: "PUE" | "PPD";
            created_at: Date;
            updated_at: Date;
            general_status: string;
            pos_stage: SalesOrderPosStage | null;
            notes: string | null;
            fiscal_configuration_id: string;
            customer: {
                id: number;
                name: string;
                lastname: string;
                company_name: string;
                fiscal_razon_social: string;
                display_name: string | null;
                is_walk_in: boolean;
            } | null;
            seller_user: {
                id: string;
                first_name: string;
                last_name: string;
                pos_user_code: number | null;
            } | null;
        };
    }>;
    private assertOrderBelongsToTerminalBranch;
    private assertQuotationBelongsToTerminalBranch;
    private toIsoDate;
    private mapPosTicketSummary;
    private mapQuotationTicketSummary;
    private mapQuotationTicketForVentas;
    private mapPosTicketForVentas;
    private personName;
    private resolveRecallActorName;
    private cajaHasItOpen;
    private markCajaPresence;
    private assertCanEditPosCustomer;
    private resolvePosCustomerUpdateId;
    private findActiveCajaOperatorByCode;
    private assertCanCoverCaja;
    private resolveCajaOperator;
    private requireCobranzaTerminal;
    private requireVentasTerminal;
    private requirePosTerminal;
    private requireOpenDailyShift;
    private resolveAccessibleBranchId;
    private userCanAccessBranch;
    private getShiftRemovedTotals;
    cajaContext(tenantId: string, userId: string, branchId?: string, operatorId?: string): Promise<{
        collector: User;
        branchId: string;
    }>;
    openShiftOfBranch(tenantId: string, branchId: string): Promise<PosDailyShift | null>;
    registerAbono(tenantId: string, cobranzaUserId: string, salesOrderId: string, dto: RegisterPosAbonoDto): Promise<{
        folio: string;
        abono_id: string;
        payment_id: string;
        amount: number;
        payment_status: string;
        amount_pending: number;
    }>;
    private getShiftCashTotals;
    private getShiftSalesStats;
    private getShiftSellerUserIds;
    private computeDenominations;
    private mapSeller;
    private mapTerminalUser;
    private mapDailyShiftSummary;
    private mapDailyShiftDetail;
    createCashOutflow(tenantId: string, terminalUserId: string, dailyShiftId: string, dto: CreateCashOutflowDto, userId: string): Promise<{
        id: string;
        currency: "MXN" | "USD";
        amount: number;
        reason: import("../../entities/pos/pos-cash-outflow.entity").PosCashOutflowReason;
        reason_label: string;
        comment: string | null;
        created_at: Date;
    }>;
    private mapPartialShift;
    private requireDirectSaleBranch;
    private directCorteNumber;
    private directCorteSales;
    private directCorteSummary;
    listDirectSaleCortes(tenantId: string, userId: string, billingBranchId?: string, date?: string): Promise<{
        date: string;
        billing_branch_id: string;
        cortes: {
            id: string;
            number: number;
            status: PosDailyShiftStatus;
            shift_date: string;
            opened_at: Date;
            closed_at: Date | null;
            sales_count: number;
            total: number;
        }[];
    }>;
    openDirectSaleCorte(tenantId: string, userId: string, billingBranchId?: string): Promise<{
        corte: {
            id: string;
            number: number;
            status: PosDailyShiftStatus;
            shift_date: string;
            opened_at: Date;
            closed_at: Date | null;
            sales_count: number;
            total: number;
        };
    }>;
    closeDirectSaleCorte(tenantId: string, userId: string, shiftId: string): Promise<{
        corte: {
            id: string;
            number: number;
            status: PosDailyShiftStatus;
            shift_date: string;
            opened_at: Date;
            closed_at: Date | null;
            sales_count: number;
            total: number;
        };
        ticket: {
            escpos_base64: string;
            print_mode: "raw_escpos_base64";
        };
    }>;
    getDirectSaleCorteTicket(tenantId: string, userId: string, shiftId: string): Promise<{
        ticket: {
            escpos_base64: string;
            print_mode: "raw_escpos_base64";
        };
    }>;
    private buildDirectCorteTicket;
}
