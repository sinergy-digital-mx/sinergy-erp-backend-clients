import { DismissReceivedDto, FiscalQueryDto, PeriodDto, ReceivedUuidsDto, SatConnectionDto, SatConnectionOptionsDto, SaveExpensesDto } from './dto/general-ledger.dto';
import { ReceivedInvoicesService } from './services/received-invoices.service';
import { SatSyncService } from './services/sat-sync.service';
type CredentialFiles = {
    certificate?: Array<{
        buffer: Buffer;
    }>;
    private_key?: Array<{
        buffer: Buffer;
    }>;
};
export declare class ReceivedInvoicesController {
    private readonly received;
    private readonly sync;
    constructor(received: ReceivedInvoicesService, sync: SatSyncService);
    list(req: any, query: PeriodDto): Promise<{
        connection: import("./services/sat-sync.service").SatConnectionView | null;
        invoices: import("./services/received-invoices.service").ReceivedRow[];
    }>;
    summary(req: any, query: PeriodDto): Promise<{
        issued: import("./services/received-invoices.service").SatTypeTotal[];
        received: import("./services/received-invoices.service").SatTypeTotal[];
    }>;
    connect(req: any, dto: SatConnectionDto, files: CredentialFiles): Promise<import("./services/sat-sync.service").SatConnectionView>;
    options(req: any, dto: SatConnectionOptionsDto): Promise<void>;
    disconnect(req: any, query: FiscalQueryDto): Promise<void>;
    syncNow(req: any, dto: FiscalQueryDto): Promise<import("./services/sat-sync.service").SatConnectionView>;
    preview(req: any, dto: ReceivedUuidsDto): Promise<(import("./services/ledger-expenses.service").ExpensePreview & {
        paid_on: string | null;
    })[]>;
    save(req: any, dto: SaveExpensesDto): Promise<{
        entries: number;
    }>;
    dismiss(req: any, dto: DismissReceivedDto): Promise<void>;
    xml(req: any, uuid: string, query: FiscalQueryDto, res: any): Promise<void>;
}
export {};
