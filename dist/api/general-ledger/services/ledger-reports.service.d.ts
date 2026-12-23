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
    accountMovements(tenantId: string, accountId: string, query: AccountMovementsDto): Promise<{
        account: {
            id: string;
            code: string;
            name: string;
            nature: import("../../../entities/general-ledger/ledger-account.entity").LedgerNature;
        };
        total: number;
        debit: number;
        credit: number;
        data: any;
    }>;
    private statementLines;
    private monthStatus;
}
