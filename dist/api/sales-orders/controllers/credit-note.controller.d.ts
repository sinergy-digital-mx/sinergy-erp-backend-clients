import { PermissionService } from '../../rbac/services/permission.service';
import { CreateCreditNoteDto, QueryCreditNotesDto, ResolveCreditNoteDto } from '../dto/credit-note.dto';
import { CreditNoteService } from '../services/credit-note.service';
export declare class CreditNoteController {
    private readonly creditNotes;
    private readonly permissions;
    constructor(creditNotes: CreditNoteService, permissions: PermissionService);
    list(query: QueryCreditNotesDto, req: any): Promise<{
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
    pending(req: any): Promise<{
        to_stamp: number;
        to_approve: number;
    }>;
    invoices(query: QueryCreditNotesDto, req: any): Promise<{
        id: any;
        folio: string;
        customer: any;
        orders: any;
        date: any;
        currency: any;
        total: number;
        available: number;
    }[]>;
    invoice(id: string, req: any): Promise<{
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
            lines: import("../utils/credit-note-lines.util").CreditNoteLineInput[];
            amount: number;
            unmatched: number;
            reason: string | null;
        } | null;
        free_amount: number | null;
        free_used: number;
    }>;
    create(dto: CreateCreditNoteDto, req: any): Promise<{
        id: string;
        status: import("../../../entities/sales-orders/credit-note-request.entity").CreditNoteRequestStatus;
        amount: number;
    }[]>;
    stamp(id: string, req: any): Promise<{
        id: string;
        folio: string;
        total: number;
        applied: number;
        in_favor: number;
    }>;
    resolve(id: string, dto: ResolveCreditNoteDto, req: any): Promise<void>;
    discard(id: string, req: any): Promise<void>;
}
