import { DataSource, EntityManager } from 'typeorm';
export declare class CustomerDebtLedgerService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    captureCharge(input: {
        tenantId: string;
        salesOrderId: string;
        userId: string | null;
        amount?: number;
        occurredAt?: Date;
    }): Promise<void>;
    capturePayment(input: {
        tenantId: string;
        salesOrderId: string;
        paymentId: string;
        userId: string | null;
        source: string;
    }): Promise<void>;
    capturePaymentReversal(input: {
        tenantId: string;
        paymentId: string;
        userId: string | null;
    }): Promise<void>;
    captureChargeReversal(input: {
        tenantId: string;
        salesOrderId: string;
        userId: string | null;
    }): Promise<void>;
    captureCreditNote(input: {
        tenantId: string;
        salesOrderId: string;
        invoiceId: string;
        amount: number;
        userId: string | null;
    }): Promise<void>;
    captureDeliveryDrop(input: {
        tenantId: string;
        salesOrderId: string;
        dropId: string;
        amount: number;
        userId: string | null;
    }): Promise<void>;
    reverseCreditNote(input: {
        tenantId: string;
        salesOrderId: string;
        invoiceId: string;
        userId: string | null;
    }): Promise<void>;
    private canCapture;
    moveOrderToCustomer(manager: EntityManager, tenantId: string, salesOrderId: string, customer: {
        id: number;
        name?: string | null;
        lastname?: string | null;
        company_name?: string | null;
        fiscal_razon_social?: string | null;
        fiscal_rfc?: string | null;
    }): Promise<void>;
    private rebalanceCustomer;
    private append;
    private insertMovement;
    private loadOrder;
    private loadPayment;
    private advanceCovered;
    private openAmount;
    private sumPayments;
    private hasSourceKey;
    private lockCustomer;
    private sourceExists;
    private latestCustomerBalance;
    private latestOrderBalance;
    private latestDueDate;
    private parseDate;
    private isDuplicate;
}
