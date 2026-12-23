import { AccountMovementsDto, CancelEntryDto, FiscalQueryDto, GenerateEntriesDto, PeriodDto, PostEntriesDto, QueryEntriesDto, SaveAccountDto, SaveEntryDto, SettingsDto, StatementQueryDto } from './dto/general-ledger.dto';
import { LedgerEntriesService } from './services/ledger-entries.service';
import { LedgerReportsService } from './services/ledger-reports.service';
import { LedgerSetupService } from './services/ledger-setup.service';
export declare class GeneralLedgerController {
    private readonly setup;
    private readonly entries;
    private readonly reports;
    constructor(setup: LedgerSetupService, entries: LedgerEntriesService, reports: LedgerReportsService);
    fiscals(req: any): Promise<import("../../entities/billing").FiscalConfiguration[]>;
    settings(req: any, query: FiscalQueryDto): Promise<{
        settings: import("../../entities/general-ledger/ledger-settings.entity").LedgerSettings | null;
        default_rules: import("./general-ledger.constants").LedgerRule[];
        groupings: Record<import("./general-ledger.constants").LedgerRuleKey, import("./general-ledger.constants").LedgerGrouping[]>;
    }>;
    start(req: any, dto: SettingsDto): Promise<import("../../entities/general-ledger/ledger-settings.entity").LedgerSettings>;
    updateSettings(req: any, dto: SettingsDto): Promise<import("../../entities/general-ledger/ledger-settings.entity").LedgerSettings>;
    accounts(req: any, query: FiscalQueryDto): Promise<import("../../entities/general-ledger/ledger-account.entity").LedgerAccount[]>;
    createAccount(req: any, dto: SaveAccountDto): Promise<import("../../entities/general-ledger/ledger-account.entity").LedgerAccount>;
    updateAccount(req: any, id: string, dto: SaveAccountDto): Promise<import("../../entities/general-ledger/ledger-account.entity").LedgerAccount>;
    movements(req: any, id: string, query: AccountMovementsDto): Promise<{
        account: {
            id: string;
            code: string;
            name: string;
            nature: import("../../entities/general-ledger/ledger-account.entity").LedgerNature;
        };
        total: number;
        opening: number;
        debit: number;
        credit: number;
        closing: number;
        data: any;
    }>;
    pending(req: any, query: PeriodDto): Promise<{
        rules: import("./services/ledger-entries.service").PendingRule[];
        issues: import("./services/ledger-source.service").SourceIssue[];
    }>;
    list(req: any, query: QueryEntriesDto): Promise<{
        data: {
            id: string;
            fiscal_configuration_id: string;
            type: import("../../entities/general-ledger/ledger-entry.entity").LedgerEntryType;
            number: number | null;
            date: string;
            period: string;
            concept: string;
            status: import("../../entities/general-ledger/ledger-entry.entity").LedgerEntryStatus;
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
    exportEntries(req: any, query: PeriodDto, res: any): Promise<void>;
    generate(req: any, dto: GenerateEntriesDto): Promise<{
        entries: number;
        documents: number;
    }>;
    post(req: any, dto: PostEntriesDto): Promise<{
        posted: number;
    }>;
    postPeriod(req: any, dto: PeriodDto): Promise<{
        posted: number;
    }>;
    create(req: any, dto: SaveEntryDto): Promise<{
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
            source_type: import("./general-ledger.constants").LedgerSourceType;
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
        type: import("../../entities/general-ledger/ledger-entry.entity").LedgerEntryType;
        number: number | null;
        date: string;
        period: string;
        concept: string;
        status: import("../../entities/general-ledger/ledger-entry.entity").LedgerEntryStatus;
        rule_key: string | null;
        is_edited: boolean;
        total_debit: number;
        total_credit: number;
        document_count: number;
    }>;
    detail(req: any, id: string): Promise<{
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
            source_type: import("./general-ledger.constants").LedgerSourceType;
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
        type: import("../../entities/general-ledger/ledger-entry.entity").LedgerEntryType;
        number: number | null;
        date: string;
        period: string;
        concept: string;
        status: import("../../entities/general-ledger/ledger-entry.entity").LedgerEntryStatus;
        rule_key: string | null;
        is_edited: boolean;
        total_debit: number;
        total_credit: number;
        document_count: number;
    }>;
    exportEntry(req: any, id: string, query: PeriodDto, res: any): Promise<void>;
    update(req: any, id: string, dto: SaveEntryDto): Promise<{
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
            source_type: import("./general-ledger.constants").LedgerSourceType;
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
        type: import("../../entities/general-ledger/ledger-entry.entity").LedgerEntryType;
        number: number | null;
        date: string;
        period: string;
        concept: string;
        status: import("../../entities/general-ledger/ledger-entry.entity").LedgerEntryStatus;
        rule_key: string | null;
        is_edited: boolean;
        total_debit: number;
        total_credit: number;
        document_count: number;
    }>;
    cancel(req: any, id: string, dto: CancelEntryDto): Promise<{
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
            source_type: import("./general-ledger.constants").LedgerSourceType;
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
        type: import("../../entities/general-ledger/ledger-entry.entity").LedgerEntryType;
        number: number | null;
        date: string;
        period: string;
        concept: string;
        status: import("../../entities/general-ledger/ledger-entry.entity").LedgerEntryStatus;
        rule_key: string | null;
        is_edited: boolean;
        total_debit: number;
        total_credit: number;
        document_count: number;
    }>;
    remove(req: any, id: string): Promise<void>;
    close(req: any, dto: PeriodDto): Promise<void>;
    reopen(req: any, dto: PeriodDto): Promise<void>;
    trialBalance(req: any, query: AccountMovementsDto): Promise<{
        drafts: number;
        rows: import("./utils/ledger-balances.util").TrialBalanceRow[];
        debit: number;
        credit: number;
        debit_balance: number;
        credit_balance: number;
    }>;
    exportTrialBalance(req: any, query: AccountMovementsDto, res: any): Promise<void>;
    balanceSheet(req: any, query: AccountMovementsDto): Promise<{
        drafts: number;
        assets: number;
        liabilities: number;
        equity: number;
        groups: import("./utils/ledger-balances.util").BalanceSheetGroup[];
    }>;
    exportBalanceSheet(req: any, query: AccountMovementsDto, res: any): Promise<void>;
    vat(req: any, query: StatementQueryDto): Promise<{
        year: number;
        months: import("./utils/ledger-balances.util").VatMonth[];
        accounts: {
            collected: string;
            paid: string;
        };
        drafts: number;
    }>;
    incomeStatement(req: any, query: StatementQueryDto): Promise<{
        year: number;
        lines: import("./utils/income-statement.util").StatementLine[];
        previous_year: import("./utils/income-statement.util").StatementLine[];
        months: {
            period: string;
            drafts: number;
            posted: number;
            closed: boolean;
        }[];
    }>;
    exportStatement(req: any, query: StatementQueryDto, res: any): Promise<void>;
}
