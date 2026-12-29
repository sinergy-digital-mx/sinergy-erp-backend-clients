import { DataSource } from 'typeorm';
import { ReceivablesService } from '../../accounting/services/receivables.service';
import type { AgentCaller, AgentConfirmResult, AgentHistoryItem, AgentTurnResult } from '../../ai/agent.types';
import { AgentLoopService } from '../../ai/services/agent-loop.service';
import { LedgerClosingService } from './ledger-closing.service';
import { LedgerEntriesService } from './ledger-entries.service';
import { LedgerReportsService } from './ledger-reports.service';
import { LedgerSetupService } from './ledger-setup.service';
import { ReceivedInvoicesService } from './received-invoices.service';
export declare class LedgerAgentService {
    private readonly dataSource;
    private readonly loop;
    private readonly setup;
    private readonly entries;
    private readonly reports;
    private readonly closing;
    private readonly received;
    private readonly receivables;
    constructor(dataSource: DataSource, loop: AgentLoopService, setup: LedgerSetupService, entries: LedgerEntriesService, reports: LedgerReportsService, closing: LedgerClosingService, received: ReceivedInvoicesService, receivables: ReceivablesService);
    turn(caller: AgentCaller, scope: {
        fiscalId: string;
        period: string;
    }, input: {
        message: string;
        history: AgentHistoryItem[];
        files?: Express.Multer.File[];
    }): Promise<AgentTurnResult>;
    confirm(caller: AgentCaller, fiscalId: string, kind: string, payload: Record<string, unknown>): Promise<AgentConfirmResult>;
    private readonly tools;
    private monthStatus;
    private reviewMonth;
    private findAccounts;
    private accountMovements;
    private partySummary;
    private listEntries;
    private similarEntries;
    private incomeStatement;
    private balanceSheet;
    private receivedInvoices;
    private prepareEntry;
    private preparePost;
    private prepareGenerate;
    private card;
    private lockReason;
    private assertUnlocked;
    private changeableMany;
    private changeable;
    private entryFrom;
}
