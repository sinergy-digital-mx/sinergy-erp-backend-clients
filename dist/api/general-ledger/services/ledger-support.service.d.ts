import { DataSource } from 'typeorm';
import { S3Service } from '../../../common/services/s3.service';
import { LedgerEntryFile } from '../../../entities/general-ledger/ledger-entry-file.entity';
import type { LedgerEntryType } from '../../../entities/general-ledger/ledger-entry.entity';
import { ElectronicInvoicePdfService } from '../../electronic-invoicing/services/electronic-invoice-pdf.service';
import { LedgerEntriesService } from './ledger-entries.service';
import { LedgerSetupService } from './ledger-setup.service';
interface UploadedFile {
    originalname: string;
    buffer: Buffer;
    mimetype?: string;
}
export type SupportState = 'ok' | 'missing' | 'none' | 'unknown';
export interface RefundRow {
    entry_id: string;
    type: LedgerEntryType;
    number: number | null;
    status: 'draft' | 'posted';
    date: string;
    concept: string;
    name: string;
    rfc: string | null;
    paid: number;
    vat: number;
    invoice: SupportState;
    complement: SupportState;
    receipt: SupportState;
    complete: boolean;
    invoices: Array<{
        uuid: string;
        folio: string | null;
        payment_method: string | null;
    }>;
    invoices_needed: number;
    files: Array<{
        id: string;
        file_name: string;
    }>;
}
export interface UploadResult {
    file: string;
    result: 'invoice' | 'complement' | 'credit_note' | 'receipt' | 'unmatched' | 'error';
    detail: string;
}
export declare class LedgerSupportService {
    private readonly dataSource;
    private readonly setup;
    private readonly entries;
    private readonly s3;
    private readonly invoicePdf;
    constructor(dataSource: DataSource, setup: LedgerSetupService, entries: LedgerEntriesService, s3: S3Service, invoicePdf: ElectronicInvoicePdfService);
    entryFiles(tenantId: string, entryId: string): Promise<{
        id: string;
        tenant_id: string;
        entry_id: string;
        source_type: string | null;
        source_id: string | null;
        file_name: string;
        mime_type: string;
        file_size: number;
        uploaded_by: string | null;
        created_at: Date;
    }[]>;
    addFiles(tenantId: string, userId: string, entryId: string, files: UploadedFile[]): Promise<{
        id: string;
        tenant_id: string;
        entry_id: string;
        source_type: string | null;
        source_id: string | null;
        file_name: string;
        mime_type: string;
        file_size: number;
        uploaded_by: string | null;
        created_at: Date;
    }[]>;
    download(tenantId: string, id: string): Promise<{
        buffer: Buffer;
        file: LedgerEntryFile;
    }>;
    removeFile(tenantId: string, id: string): Promise<void>;
    refund(tenantId: string, fiscalId: string, period: string): Promise<RefundRow[]>;
    receive(tenantId: string, userId: string, fiscalId: string, period: string, files: UploadedFile[]): Promise<UploadResult[]>;
    zip(tenantId: string, fiscalId: string, period: string, ids: string[]): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    private addFolder;
    private placeReceipt;
    private storeXml;
    private linkPurchase;
    private storeFile;
    private file;
    private filesOf;
    private invoicesOf;
    private complementsOf;
    private xmlOf;
    private purchasePdfs;
}
export {};
