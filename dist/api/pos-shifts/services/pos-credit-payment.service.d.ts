import { DataSource, Repository } from 'typeorm';
import { PosCreditPayment } from '../../../entities/pos/pos-credit-payment.entity';
import { PosShiftAbono } from '../../../entities/pos/pos-shift-abono.entity';
import { ExchangeRateService } from '../../exchange-rate/exchange-rate.service';
import { PaymentComplementService } from '../../sales-orders/services/payment-complement.service';
import { SalesOrderPosReceiptService } from '../../sales-orders/services/sales-order-pos-receipt.service';
import { SalesOrderService } from '../../sales-orders/services/sales-order.service';
import { RegisterCreditPaymentDto } from '../dto/register-credit-payment.dto';
import { PosShiftsService } from '../pos-shifts.service';
export declare class PosCreditPaymentService {
    private readonly dataSource;
    private readonly creditPaymentRepo;
    private readonly abonoRepo;
    private readonly posShifts;
    private readonly salesOrders;
    private readonly receipts;
    private readonly complements;
    private readonly exchangeRates;
    private readonly logger;
    constructor(dataSource: DataSource, creditPaymentRepo: Repository<PosCreditPayment>, abonoRepo: Repository<PosShiftAbono>, posShifts: PosShiftsService, salesOrders: SalesOrderService, receipts: SalesOrderPosReceiptService, complements: PaymentComplementService, exchangeRates: ExchangeRateService);
    listCustomers(tenantId: string, userId: string, branchId?: string, search?: string): Promise<{
        customer_id: number;
        customer_name: string;
        rfc: {} | null;
        orders_count: number;
        pending_mxn: number;
        oldest_at: unknown;
    }[]>;
    listOrders(tenantId: string, userId: string, customerId: number, branchId?: string): Promise<{
        orders: {
            id: string;
            folio: string;
            created_at: any;
            branch_name: any;
            document_currency: string;
            due_date: string | null;
            overdue: boolean;
            total_mxn: number;
            paid_mxn: number;
            pending_mxn: number;
            exchange_rate: number | null;
            pending_usd: number | null;
            usd_invoice: boolean;
            invoice: {
                folio: string;
                needs_complement: boolean;
            } | null;
        }[];
        usd_exchange_rate: number | null;
        credit: {
            limit: number | null;
            currency: string;
            limit_mxn: number | null;
            days: number | null;
            used_mxn: number;
            available_mxn: number | null;
            overdue_mxn: number;
        };
    }>;
    orderDetail(tenantId: string, userId: string, orderId: string, branchId?: string): Promise<{
        id: any;
        folio: any;
        seller_name: any;
        notes: any;
        lines: {
            id: any;
            name: any;
            quantity: number;
            uom: any;
            total_mxn: number;
        }[];
        payments: {
            id: any;
            amount_mxn: number;
            payment_date: any;
            method_label: string;
            reference: any;
        }[];
    }>;
    register(tenantId: string, userId: string, dto: RegisterCreditPaymentDto): Promise<{
        complement_status: import("../../../entities/pos/pos-credit-payment.entity").PosCreditComplementStatus;
        complement_error: string | null;
        ticket: {
            escpos_base64: string;
            print_mode: "raw_escpos_base64";
        };
        folio: string;
        created_at: Date;
        customer_name: string;
        cashier_name: string;
        branch_name: string;
        method_label: string;
        reference: string | null;
        currency: "USD" | "MXN";
        amount: number;
        exchange_rate: number | null;
        amount_mxn: number;
        lines: {
            sales_order_id: string;
            folio: string;
            order_date: Date | null;
            invoice: string | null;
            amount: number;
            amount_mxn: number;
            balance_mxn: number;
            balance_usd: number | null;
            complement_invoice_id: string | null;
        }[];
        customer_balance_mxn: number;
        complements: {
            id: string;
            folio: string;
            uuid: string;
        }[];
        complement_pending: boolean;
        id: string;
    }>;
    listRecent(tenantId: string, userId: string, branchId?: string): Promise<{
        folio: string;
        method_label: string;
        amount: number;
        amount_mxn: number;
        orders_count: number;
    }[]>;
    findOne(tenantId: string, userId: string, id: string, branchId?: string): Promise<{
        complement_status: import("../../../entities/pos/pos-credit-payment.entity").PosCreditComplementStatus;
        complement_error: string | null;
        ticket: {
            escpos_base64: string;
            print_mode: "raw_escpos_base64";
        };
        folio: string;
        created_at: Date;
        customer_name: string;
        cashier_name: string;
        branch_name: string;
        method_label: string;
        reference: string | null;
        currency: "USD" | "MXN";
        amount: number;
        exchange_rate: number | null;
        amount_mxn: number;
        lines: {
            sales_order_id: string;
            folio: string;
            order_date: Date | null;
            invoice: string | null;
            amount: number;
            amount_mxn: number;
            balance_mxn: number;
            balance_usd: number | null;
            complement_invoice_id: string | null;
        }[];
        customer_balance_mxn: number;
        complements: {
            id: string;
            folio: string;
            uuid: string;
        }[];
        complement_pending: boolean;
        id: string;
    }>;
    retryComplement(tenantId: string, userId: string, id: string, branchId?: string): Promise<{
        complement_status: import("../../../entities/pos/pos-credit-payment.entity").PosCreditComplementStatus;
        complement_error: string | null;
        ticket: {
            escpos_base64: string;
            print_mode: "raw_escpos_base64";
        };
        folio: string;
        created_at: Date;
        customer_name: string;
        cashier_name: string;
        branch_name: string;
        method_label: string;
        reference: string | null;
        currency: "USD" | "MXN";
        amount: number;
        exchange_rate: number | null;
        amount_mxn: number;
        lines: {
            sales_order_id: string;
            folio: string;
            order_date: Date | null;
            invoice: string | null;
            amount: number;
            amount_mxn: number;
            balance_mxn: number;
            balance_usd: number | null;
            complement_invoice_id: string | null;
        }[];
        customer_balance_mxn: number;
        complements: {
            id: string;
            folio: string;
            uuid: string;
        }[];
        complement_pending: boolean;
        id: string;
    }>;
    private apply;
    private stampPending;
    private view;
    private customerBalance;
    private usdDebtAdjustments;
    private load;
    private context;
    private dailyRate;
    private invoicesByOrder;
}
