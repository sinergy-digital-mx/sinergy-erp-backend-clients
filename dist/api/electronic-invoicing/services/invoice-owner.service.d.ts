import { DataSource } from 'typeorm';
import { Party } from '../utils/invoice-owner.util';
export interface OwnerSuggestion {
    order_id: string;
    folio: string;
    name: string;
    total: number;
    date: string;
    same_total: boolean;
}
export interface OwnerMismatch {
    code: 'INVOICE_OWNER_MISMATCH';
    message: string;
    detail: string;
    kind: 'sale' | 'purchase';
    invoice: {
        folio: string | null;
        total: number | null;
    };
    belongs_to: Party;
    expected: Party;
    can_keep: boolean;
    suggestions: OwnerSuggestion[];
}
interface UploadedFile {
    buffer: Buffer;
    originalname?: string;
}
export declare const canKeepInvoice: (error: unknown) => boolean;
export declare class InvoiceOwnerService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    assertSale(tenantId: string, orderId: string, files: {
        xml?: UploadedFile;
        pdf?: UploadedFile;
    }): Promise<void>;
    assertPurchase(tenantId: string, orderId: string, file: UploadedFile, isInvoice: boolean): Promise<void>;
    private order;
    private assert;
    private fromXml;
    private fromPdf;
    private ownCompanies;
    private knownParty;
    private suggest;
}
export {};
