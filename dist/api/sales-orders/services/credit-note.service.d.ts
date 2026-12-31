import { DataSource } from 'typeorm';
import { CustomerCreditLedgerService } from '../../accounting/services/customer-credit-ledger.service';
import { CustomerDebtLedgerService } from '../../accounting/services/customer-debt-ledger.service';
import { ElectronicInvoiceService } from '../../electronic-invoicing/services/electronic-invoice.service';
import { CreateCreditNoteDto, QueryCreditNotesDto } from '../dto/credit-note.dto';
import { CreditNoteLineInput } from '../utils/credit-note-lines.util';
import { SalesOrderCreationSettingsService } from './sales-order-creation-settings.service';
export declare class CreditNoteService {
    private readonly dataSource;
    private readonly invoices;
    private readonly settings;
    private readonly debtLedger;
    private readonly creditLedger;
    private readonly logger;
    constructor(dataSource: DataSource, invoices: ElectronicInvoiceService, settings: SalesOrderCreationSettingsService, debtLedger: CustomerDebtLedgerService, creditLedger: CustomerCreditLedgerService);
    list(tenantId: string, query: QueryCreditNotesDto, canApprove: boolean, userId: string): Promise<{
        free_amount: number | null;
        can_approve: boolean;
        credit_balance: {
            currency: string;
            amount: number;
        }[];
        returns: {
            sales_order_id: any;
            order_folio: any;
            customer_id: number;
            customer: any;
            invoice_id: any;
            invoice_folio: string;
            currency: any;
            amount: number;
            products: number;
            created_at: any;
        }[];
        requests: any;
        notes: any;
        total: number;
        month: {
            count: number;
            amount: number;
        };
    }>;
    pendingCount(tenantId: string): Promise<{
        to_stamp: number;
        to_approve: number;
    }>;
    searchInvoices(tenantId: string, query: QueryCreditNotesDto): Promise<{
        id: any;
        folio: string;
        customer: any;
        orders: any;
        date: any;
        currency: any;
        total: number;
        available: number;
    }[]>;
    invoiceDetail(tenantId: string, invoiceId: string): Promise<{
        id: string;
        folio: string;
        date: Date;
        customer: any;
        currency: string;
        total: number;
        available: number;
        orders: {
            id: string;
            folio: string;
            pending: number;
        }[];
        concepts: {
            index: number;
            order_id: string;
            description: string;
            unit: string;
            quantity: number;
            remaining_quantity: number;
            unit_price: number;
            tax_factor: number;
        }[];
        returned: {
            lines: CreditNoteLineInput[];
            amount: number;
            unmatched: number;
            reason: string | null;
        } | null;
        free_amount: number | null;
        free_used: number;
    }>;
    create(tenantId: string, userId: string, dto: CreateCreditNoteDto): Promise<{
        id: string;
        status: import("../../../entities/sales-orders/credit-note-request.entity").CreditNoteRequestStatus;
        amount: number;
    }[]>;
    resolve(tenantId: string, userId: string, id: string, approve: boolean, note?: string): Promise<void>;
    discard(tenantId: string, id: string): Promise<void>;
    stamp(tenantId: string, userId: string, id: string): Promise<{
        id: string;
        folio: string;
        total: number;
        applied: number;
        in_favor: number;
    }>;
    private markStamped;
    private context;
    private unapprovedClaims;
    private suggestion;
    private coveredRequests;
    private pendingReturns;
    private creditBalance;
    private paid;
    private ownNotes;
    private balance;
    private post;
    private find;
    private move;
    private common;
    private exclusive;
}
