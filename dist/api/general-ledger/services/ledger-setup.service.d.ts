import { DataSource, EntityManager } from 'typeorm';
import { FiscalConfiguration } from '../../../entities/billing/fiscal-configuration.entity';
import { LedgerAccount } from '../../../entities/general-ledger/ledger-account.entity';
import { LedgerSettings } from '../../../entities/general-ledger/ledger-settings.entity';
import type { SaveAccountDto, SettingsDto } from '../dto/general-ledger.dto';
import { LedgerConcept } from '../general-ledger.constants';
import type { LedgerParty } from '../utils/ledger-postings.util';
export declare class LedgerSetupService {
    private readonly dataSource;
    constructor(dataSource: DataSource);
    assertFiscal(tenantId: string, fiscalId: string): Promise<FiscalConfiguration>;
    listFiscals(tenantId: string): Promise<FiscalConfiguration[]>;
    getSettings(tenantId: string, fiscalId: string): Promise<LedgerSettings | null>;
    requireSettings(tenantId: string, fiscalId: string): Promise<LedgerSettings>;
    start(tenantId: string, userId: string, dto: SettingsDto): Promise<LedgerSettings>;
    updateSettings(tenantId: string, userId: string, dto: SettingsDto): Promise<LedgerSettings>;
    listAccounts(tenantId: string, fiscalId: string): Promise<LedgerAccount[]>;
    saveAccount(tenantId: string, dto: SaveAccountDto, id?: string): Promise<LedgerAccount>;
    private assertParent;
    private validAccounts;
}
export declare class AccountResolver {
    private readonly manager;
    private readonly settings;
    private readonly parties;
    private readonly nextCode;
    private readonly created;
    private codes;
    private accounts;
    constructor(manager: EntityManager, settings: LedgerSettings);
    load(): Promise<void>;
    resolve(concept: LedgerConcept, party: LedgerParty | null): string;
    flush(): Promise<void>;
}
