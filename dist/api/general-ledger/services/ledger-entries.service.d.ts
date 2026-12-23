import { DataSource } from 'typeorm';
import type { GenerateEntriesDto, PostEntriesDto, QueryEntriesDto, SaveEntryDto } from '../dto/general-ledger.dto';
import { LedgerRuleKey } from '../general-ledger.constants';
import { LedgerSetupService } from './ledger-setup.service';
import { LedgerSourceService, SourceIssue } from './ledger-source.service';
export interface PendingRule {
    key: LedgerRuleKey;
    documents: number;
    total: number;
    entries: number;
}
export declare class LedgerEntriesService {
    private readonly dataSource;
    private readonly setup;
    private readonly sources;
    constructor(dataSource: DataSource, setup: LedgerSetupService, sources: LedgerSourceService);
    list(tenantId: string, query: QueryEntriesDto): Promise<{
        data: {
            id: string;
            fiscal_configuration_id: string;
            type: import("../../../entities/general-ledger/ledger-entry.entity").LedgerEntryType;
            number: number | null;
            date: string;
            period: string;
            concept: string;
            status: import("../../../entities/general-ledger/ledger-entry.entity").LedgerEntryStatus;
            rule_key: string | null;
            is_edited: boolean;
            total_debit: number;
            total_credit: number;
            document_count: number;
        }[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        period_closed: boolean;
        stats: {
            count: number;
            amount: number;
            type: string;
            status: string;
        }[];
    }>;
    detail(tenantId: string, id: string): Promise<{
        cancel_reason: string | null;
        created_by_name: string | null;
        posted_by_name: string | null;
        posted_at: Date | null;
        lines: {
            line_number: number;
            account_id: string;
            account_code: string;
            account_name: string;
            reference: string | null;
            description: string | null;
            debit: number;
            credit: number;
            billing_branch_id: string | null;
            branch: string | null;
        }[];
        documents: {
            total: number;
            id: string;
            entry_id: string;
            source_type: import("../general-ledger.constants").LedgerSourceType;
            source_id: string;
            date: string;
            folio: string | null;
            invoice_folio: string | null;
            uuid: string | null;
            rfc: string | null;
            name: string | null;
        }[];
        id: string;
        fiscal_configuration_id: string;
        type: import("../../../entities/general-ledger/ledger-entry.entity").LedgerEntryType;
        number: number | null;
        date: string;
        period: string;
        concept: string;
        status: import("../../../entities/general-ledger/ledger-entry.entity").LedgerEntryStatus;
        rule_key: string | null;
        is_edited: boolean;
        total_debit: number;
        total_credit: number;
        document_count: number;
    }>;
    pending(tenantId: string, fiscalId: string, period: string): Promise<{
        rules: PendingRule[];
        issues: SourceIssue[];
    }>;
    generate(tenantId: string, userId: string, dto: GenerateEntriesDto): Promise<{
        entries: number;
        documents: number;
    }>;
    save(tenantId: string, userId: string, dto: SaveEntryDto, id?: string): Promise<{
        cancel_reason: string | null;
        created_by_name: string | null;
        posted_by_name: string | null;
        posted_at: Date | null;
        lines: {
            line_number: number;
            account_id: string;
            account_code: string;
            account_name: string;
            reference: string | null;
            description: string | null;
            debit: number;
            credit: number;
            billing_branch_id: string | null;
            branch: string | null;
        }[];
        documents: {
            total: number;
            id: string;
            entry_id: string;
            source_type: import("../general-ledger.constants").LedgerSourceType;
            source_id: string;
            date: string;
            folio: string | null;
            invoice_folio: string | null;
            uuid: string | null;
            rfc: string | null;
            name: string | null;
        }[];
        id: string;
        fiscal_configuration_id: string;
        type: import("../../../entities/general-ledger/ledger-entry.entity").LedgerEntryType;
        number: number | null;
        date: string;
        period: string;
        concept: string;
        status: import("../../../entities/general-ledger/ledger-entry.entity").LedgerEntryStatus;
        rule_key: string | null;
        is_edited: boolean;
        total_debit: number;
        total_credit: number;
        document_count: number;
    }>;
    post(tenantId: string, userId: string, dto: PostEntriesDto): Promise<{
        posted: number;
    }>;
    postPeriod(tenantId: string, userId: string, fiscalId: string, period: string): Promise<{
        posted: number;
    }>;
    cancel(tenantId: string, id: string, reason: string): Promise<{
        cancel_reason: string | null;
        created_by_name: string | null;
        posted_by_name: string | null;
        posted_at: Date | null;
        lines: {
            line_number: number;
            account_id: string;
            account_code: string;
            account_name: string;
            reference: string | null;
            description: string | null;
            debit: number;
            credit: number;
            billing_branch_id: string | null;
            branch: string | null;
        }[];
        documents: {
            total: number;
            id: string;
            entry_id: string;
            source_type: import("../general-ledger.constants").LedgerSourceType;
            source_id: string;
            date: string;
            folio: string | null;
            invoice_folio: string | null;
            uuid: string | null;
            rfc: string | null;
            name: string | null;
        }[];
        id: string;
        fiscal_configuration_id: string;
        type: import("../../../entities/general-ledger/ledger-entry.entity").LedgerEntryType;
        number: number | null;
        date: string;
        period: string;
        concept: string;
        status: import("../../../entities/general-ledger/ledger-entry.entity").LedgerEntryStatus;
        rule_key: string | null;
        is_edited: boolean;
        total_debit: number;
        total_credit: number;
        document_count: number;
    }>;
    removeDraft(tenantId: string, id: string): Promise<void>;
    closePeriod(tenantId: string, userId: string, fiscalId: string, period: string): Promise<void>;
    reopenPeriod(tenantId: string, fiscalId: string, period: string): Promise<void>;
    exportExcel(tenantId: string, fiscalId: string, period: string, entryId?: string): Promise<{
        buffer: Buffer<ArrayBufferLike>;
        filename: string;
    }>;
    private loadRules;
    private claimed;
    private changedSources;
    private lineViews;
    private find;
    private assertLines;
    private lock;
    private lastNumber;
    private isClosed;
    private assertOpen;
}
