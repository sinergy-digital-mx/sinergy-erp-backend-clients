import { Repository } from 'typeorm';
import { ElectronicInvoice } from '../../../entities/electronic-invoicing/electronic-invoice.entity';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import { FinkokProviderConfigurationService } from '../../electronic-invoicing/services/finkok-provider-configuration.service';
export interface ComplementPaymentLine {
    salesOrderId: string;
    paymentId: string;
    amount: number;
    amountMxn: number;
    settles: boolean;
}
export interface ComplementPayment {
    paymentDate: string;
    paymentMethod: string;
    reference: string | null;
    currency: 'MXN' | 'USD';
    exchangeRate: number | null;
    lines: ComplementPaymentLine[];
}
export interface ComplementDocument {
    sales_order_id: string;
    payment_id: string;
    invoice_id: string;
    uuid: string;
    installment: number;
    previous_balance: number;
    paid: number;
    balance: number;
    currency: 'MXN' | 'USD';
}
export interface ComplementResult {
    stamped: Array<{
        invoice: ElectronicInvoice;
        documents: ComplementDocument[];
    }>;
    notNeeded: Array<{
        salesOrderId: string;
        reason: string;
    }>;
    failed: Array<{
        salesOrderId: string;
        reason: string;
    }>;
}
export declare class PaymentComplementService {
    private readonly invoiceRepo;
    private readonly orderRepo;
    private readonly invoices;
    private readonly finkokConfig;
    constructor(invoiceRepo: Repository<ElectronicInvoice>, orderRepo: Repository<SalesOrder>, invoices: ElectronicInvoiceService, finkokConfig: FinkokProviderConfigurationService);
    findForOrder(tenantId: string, salesOrderId: string): Promise<ElectronicInvoice[]>;
    private findForInvoice;
    documentsOf(invoice: ElectronicInvoice): ComplementDocument[];
    stamp(tenantId: string, userId: string, folio: string, payments: ComplementPayment[], metadata?: Record<string, unknown>): Promise<ComplementResult>;
    private stampReceiver;
    private payableInvoice;
}
