import { DataSource } from 'typeorm';
import { ReceivedCfdi } from '../utils/received-cfdi.util';
import { LedgerEntriesService } from './ledger-entries.service';
import { LedgerSetupService } from './ledger-setup.service';
export interface ExpensePreview {
    file: string;
    error: string | null;
    cfdi: ReceivedCfdi | null;
    account_id: string | null;
    is_vendor: boolean;
}
export declare class LedgerExpensesService {
    private readonly dataSource;
    private readonly setup;
    private readonly entries;
    constructor(dataSource: DataSource, setup: LedgerSetupService, entries: LedgerEntriesService);
    preview(tenantId: string, fiscalId: string, files: Array<{
        originalname: string;
        buffer: Buffer;
    }>): Promise<ExpensePreview[]>;
    save(tenantId: string, userId: string | null, fiscalId: string, files: Array<{
        originalname: string;
        buffer: Buffer;
    }>, rawItems: string): Promise<{
        entries: number;
    }>;
    private keepXml;
    private createEntry;
    private usedUuids;
    private lastAccounts;
    private assertAccounts;
}
