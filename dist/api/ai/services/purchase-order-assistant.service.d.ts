import { DataSource } from 'typeorm';
import { AiClientService } from './ai-client.service';
import { AssistantDraftLine, AssistantHistoryItem, AssistantLine, OrderAssistantBase } from './order-assistant.base';
type Currency = 'MXN' | 'USD';
export interface PurchaseExpense {
    concept: string;
    amount: number | null;
    currency: Currency;
    include_in_invoice: boolean;
}
export interface PurchaseDraftLine extends AssistantDraftLine {
    unit_cost: number | null;
    amount: number | null;
    iva_percentage: number | null;
}
interface PurchaseHeader {
    currency: Currency | null;
    invoice_numbers: string[];
    pedimento_number: string | null;
    customs_date: string | null;
    customs_exchange_rate: number | null;
    delivery_date: string | null;
    notes: string | null;
    document_total: number | null;
}
export interface PurchaseDraft extends PurchaseHeader {
    lines: PurchaseDraftLine[];
    expenses: PurchaseExpense[];
}
export interface PurchaseTurnInput {
    message: string;
    history: AssistantHistoryItem[];
    draft: Partial<PurchaseDraft>;
    vendor_id: string | null;
    billing_branch_id: string | null;
}
export interface PurchaseUnit {
    product_id: string;
    uom_id: string;
    name: string;
    cost: number | null;
    currency: Currency | null;
    iva_percentage: number | null;
}
export interface PurchaseReview {
    units: PurchaseUnit[];
    duplicates: {
        id: string;
        folio: string;
        invoice: string;
    }[];
}
export interface PurchaseVendor {
    id: string;
    name: string;
    detail: string | null;
    vendor_type: string | null;
}
export interface PurchaseLine extends AssistantLine {
    code: string | null;
    unit_cost: number | null;
    amount: number | null;
    iva_percentage: number | null;
}
export interface PurchaseTurnResult extends PurchaseHeader {
    reply: string;
    vendor: {
        status: 'found' | 'ambiguous' | 'not_found' | 'missing';
        hint: string | null;
        selected: PurchaseVendor | null;
        options: PurchaseVendor[];
    };
    lines: PurchaseLine[];
    expenses: PurchaseExpense[];
}
export declare class PurchaseOrderAssistantService extends OrderAssistantBase {
    constructor(ai: AiClientService, dataSource: DataSource);
    turn(tenantId: string, input: PurchaseTurnInput, files?: Express.Multer.File[]): Promise<PurchaseTurnResult>;
    review(tenantId: string, vendorId: string | null, productIds: string[], invoices: string[]): Promise<PurchaseReview>;
    learn(tenantId: string, vendorId: string, items: {
        ref: string;
        code?: string | null;
        product_id: string;
    }[]): Promise<{
        saved: number;
    }>;
    private loadVendor;
    private resolveVendor;
    private vendorProducts;
    private findDuplicates;
    private productUnits;
    private usualConcepts;
    private turnText;
}
export declare function vendorScope(vendorId: string): string;
export {};
