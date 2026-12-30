import { DataSource } from 'typeorm';
import type { LedgerEntryType } from '../../../entities/general-ledger/ledger-entry.entity';
import { AiClientService } from '../../ai/services/ai-client.service';
import { LedgerEntriesService } from './ledger-entries.service';
import { LedgerSetupService } from './ledger-setup.service';
export type BankMovementState = 'matched' | 'registered' | 'missing';
export declare class LedgerBanksService {
    private readonly dataSource;
    private readonly setup;
    private readonly entries;
    private readonly ai;
    constructor(dataSource: DataSource, setup: LedgerSetupService, entries: LedgerEntriesService, ai: AiClientService);
    accounts(tenantId: string, fiscalId: string): Promise<{
        id: string;
        name: string;
        bank_name: string;
        account_number: string;
        ledger_account_id: string | null;
        last_date: string | null;
    }[]>;
    setLedgerAccount(tenantId: string, fiscalId: string, bankId: string, accountId: string | null): Promise<void>;
    importStatement(tenantId: string, userId: string, fiscalId: string, bankId: string, file: {
        originalname: string;
        buffer: Buffer;
    }): Promise<{
        import_id: `${string}-${string}-${string}-${string}-${string}` | null;
        read: number;
        added: number;
        repeated: number;
        from: string;
        to: string;
        broken: number;
    }>;
    removeImport(tenantId: string, fiscalId: string, importId: string): Promise<{
        removed: number;
    }>;
    movements(tenantId: string, fiscalId: string, bankId: string, period: string): Promise<{
        movements: {
            id: string;
            import_id: string;
            date: string;
            description: string;
            reference: string | null;
            amount: number;
            balance: number | null;
            state: BankMovementState;
            match_kind: "none" | "auto" | "manual" | null;
            entry: {
                id: string;
                type: LedgerEntryType;
                number: number | null;
                status: "draft" | "posted";
                concept: string;
            } | null;
            payment: {
                kind: "collection" | "vendor_payment";
                name: string;
                folio: string;
            } | null;
        }[];
        not_in_bank: {
            pending: number;
            amount: number;
            id: string;
            type: LedgerEntryType;
            number: number | null;
            status: "draft" | "posted";
            date: string;
            concept: string;
        }[];
        bank_balance: number | null;
        ledger_balance: number;
        loaded_to: string | null;
    }>;
    options(tenantId: string, fiscalId: string, movementId: string, search?: string): Promise<{
        pending: number;
        amount: number;
        id: string;
        type: LedgerEntryType;
        number: number | null;
        status: "draft" | "posted";
        date: string;
        concept: string;
    }[]>;
    link(tenantId: string, fiscalId: string, movementId: string, entryId: string | null): Promise<void>;
    createEntries(tenantId: string, userId: string, fiscalId: string, ids: string[], accountId: string, concept?: string): Promise<{
        entries: number;
    }>;
    exportExcel(tenantId: string, fiscalId: string, bankId: string, period: string): Promise<{
        buffer: Buffer<ArrayBufferLike>;
        filename: string;
    }>;
    private read;
    private autoMatch;
    private candidates;
    private bankEntries;
    private heads;
    private registered;
    private ledgerBalance;
    private bank;
    private movement;
}
export declare const entryName: (entry: {
    type: LedgerEntryType;
    number: number | null;
}) => string;
export declare function monthRange(period: string): {
    from: string;
    to: string;
};
