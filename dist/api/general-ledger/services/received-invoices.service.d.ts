import { DataSource } from 'typeorm';
import type { SatConnection } from '../../../entities/general-ledger/sat-connection.entity';
import { ExpensePreview, LedgerExpensesService } from './ledger-expenses.service';
import { LedgerSetupService } from './ledger-setup.service';
export type ReceivedState = 'pending' | 'purchase' | 'recorded' | 'dismissed' | 'other' | 'cancelled';
export interface ReceivedRow {
    uuid: string;
    type: string;
    date: string;
    folio: string | null;
    rfc: string;
    name: string;
    description: string | null;
    payment_method: string | null;
    currency: string;
    total: number;
    state: ReceivedState;
    entry_id: string | null;
}
export interface SatTypeTotal {
    type: 'I' | 'E' | 'P';
    count: number;
    total: number;
    foreign: number;
    cancelled: number;
}
export declare class ReceivedInvoicesService {
    private readonly dataSource;
    private readonly setup;
    private readonly expenses;
    private readonly logger;
    constructor(dataSource: DataSource, setup: LedgerSetupService, expenses: LedgerExpensesService);
    list(tenantId: string, fiscalId: string, period: string): Promise<ReceivedRow[]>;
    summary(tenantId: string, fiscalId: string, period: string): Promise<{
        issued: SatTypeTotal[];
        received: SatTypeTotal[];
    }>;
    preview(tenantId: string, fiscalId: string, uuids: string[]): Promise<Array<ExpensePreview & {
        paid_on: string | null;
    }>>;
    save(tenantId: string, userId: string | null, fiscalId: string, rawItems: string): Promise<{
        entries: number;
    }>;
    dismiss(tenantId: string, fiscalId: string, uuids: string[], dismissed: boolean): Promise<void>;
    xml(tenantId: string, fiscalId: string, uuid: string): Promise<{
        filename: string;
        content: string;
    }>;
    store(connection: SatConnection, rfc: string, files: string[]): Promise<number>;
    markCancelled(connection: SatConnection, lines: string[]): Promise<void>;
    autoDraft(connection: SatConnection, today: string): Promise<number>;
    private get repo();
    private withState;
    private withXml;
    private active;
    private paidOn;
}
