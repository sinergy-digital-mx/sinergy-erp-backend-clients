import { DataSource } from 'typeorm';
import type { AccountMovementsDto, StatementQueryDto } from '../dto/general-ledger.dto';
import { StatementLine } from '../utils/income-statement.util';
import { LedgerSetupService } from './ledger-setup.service';
export declare class LedgerReportsService {
    private readonly dataSource;
    private readonly setup;
    constructor(dataSource: DataSource, setup: LedgerSetupService);
    incomeStatement(tenantId: string, query: StatementQueryDto): Promise<{
        year: number;
        lines: StatementLine[];
        previous_year: StatementLine[];
        months: {
            period: string;
            drafts: number;
            posted: number;
            closed: boolean;
        }[];
    }>;
    exportStatement(tenantId: string, query: StatementQueryDto): Promise<{
        buffer: Buffer<ArrayBufferLike>;
        filename: string;
    }>;
    trialBalance(tenantId: string, query: AccountMovementsDto): Promise<{
        drafts: number;
        rows: import("../utils/ledger-balances.util").TrialBalanceRow[];
        debit: number;
        credit: number;
        debit_balance: number;
        credit_balance: number;
    }>;
    balanceSheet(tenantId: string, query: AccountMovementsDto): Promise<{
        drafts: number;
        assets: number;
        liabilities: number;
        equity: number;
        groups: import("../utils/ledger-balances.util").BalanceSheetGroup[];
    }>;
    exportTrialBalance(tenantId: string, query: AccountMovementsDto): Promise<{
        buffer: Buffer<ArrayBufferLike>;
        filename: string;
    }>;
    exportBalanceSheet(tenantId: string, query: AccountMovementsDto): Promise<{
        buffer: Buffer<ArrayBufferLike>;
        filename: string;
    }>;
    vat(tenantId: string, query: StatementQueryDto): Promise<{
        year: number;
        months: import("../utils/ledger-balances.util").VatMonth[];
        accounts: {
            collected: string;
            paid: string;
        };
        drafts: number;
    }>;
    accountMovements(tenantId: string, accountId: string, query: AccountMovementsDto): Promise<{
        account: {
            id: string;
            code: string;
            name: string;
            nature: import("../../../entities/general-ledger/ledger-account.entity").LedgerNature;
        };
        total: number;
        opening: number;
        debit: number;
        credit: number;
        closing: number;
        data: any;
    }>;
    private loadBalances;
    private draftCount;
    private statementLines;
    private monthStatus;
}
