import { BankEntriesDto, BankLedgerAccountDto, BankLinkDto, BankOptionsDto, BankPeriodDto, FiscalQueryDto, PayablesExportDto, PeriodDto, RefundZipDto } from './dto/general-ledger.dto';
import { LedgerBanksService } from './services/ledger-banks.service';
import { LedgerPayablesService } from './services/ledger-payables.service';
import { LedgerSupportService } from './services/ledger-support.service';
type Uploaded = {
    originalname: string;
    buffer: Buffer;
    mimetype?: string;
};
export declare class LedgerBanksController {
    private readonly banks;
    private readonly payables;
    private readonly support;
    constructor(banks: LedgerBanksService, payables: LedgerPayablesService, support: LedgerSupportService);
    accounts(req: any, query: FiscalQueryDto): Promise<{
        id: string;
        name: string;
        bank_name: string;
        account_number: string;
        ledger_account_id: string | null;
        last_date: string | null;
    }[]>;
    setLedgerAccount(req: any, id: string, dto: BankLedgerAccountDto): Promise<void>;
    movements(req: any, id: string, query: BankPeriodDto): Promise<{
        movements: {
            id: string;
            import_id: string;
            date: string;
            description: string;
            reference: string | null;
            amount: number;
            balance: number | null;
            state: import("./services/ledger-banks.service").BankMovementState;
            match_kind: "none" | "auto" | "manual" | null;
            entry: {
                id: string;
                type: import("../../entities/general-ledger/ledger-entry.entity").LedgerEntryType;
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
            type: import("../../entities/general-ledger/ledger-entry.entity").LedgerEntryType;
            number: number | null;
            status: "draft" | "posted";
            date: string;
            concept: string;
        }[];
        bank_balance: number | null;
        ledger_balance: number;
        loaded_to: string | null;
    }>;
    exportMovements(req: any, id: string, query: BankPeriodDto, res: any): Promise<void>;
    statement(req: any, id: string, dto: FiscalQueryDto, file: Uploaded | undefined, res: any): Promise<void>;
    removeImport(req: any, importId: string, query: FiscalQueryDto): Promise<{
        removed: number;
    }>;
    options(req: any, id: string, query: BankOptionsDto): Promise<{
        pending: number;
        amount: number;
        id: string;
        type: import("../../entities/general-ledger/ledger-entry.entity").LedgerEntryType;
        number: number | null;
        status: "draft" | "posted";
        date: string;
        concept: string;
    }[]>;
    link(req: any, id: string, dto: BankLinkDto): Promise<void>;
    createEntries(req: any, dto: BankEntriesDto): Promise<{
        entries: number;
    }>;
    payablesList(req: any, query: FiscalQueryDto): Promise<{
        today: string;
        vendors: {
            items: import("./utils/payables.util").PayableItem[];
            overdue: number;
            pending: number;
            pending_usd: number;
            buckets: Record<import("./utils/payables.util").PayableBucket, number>;
            key: string;
            vendor_id: string | null;
            name: string;
            rfc: string | null;
            ledger_balance: number | null;
        }[];
        summary: {
            pending: number;
            pending_usd: number;
            overdue: number;
            buckets: Record<import("./utils/payables.util").PayableBucket, number>;
            cash_invoices: {
                count: number;
                total: number;
                late: number;
            };
        };
    }>;
    exportPayables(req: any, query: PayablesExportDto, res: any): Promise<void>;
    refund(req: any, query: PeriodDto): Promise<import("./services/ledger-support.service").RefundRow[]>;
    receive(req: any, dto: PeriodDto, files: Uploaded[], res: any): Promise<void>;
    zip(req: any, dto: RefundZipDto, res: any): Promise<void>;
    files(req: any, id: string): Promise<{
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
    addFiles(req: any, id: string, files: Uploaded[]): Promise<{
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
    file(req: any, id: string, res: any): Promise<void>;
    removeFile(req: any, id: string): Promise<void>;
}
export {};
