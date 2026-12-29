import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LedgerAccount } from '../../entities/general-ledger/ledger-account.entity';
import { LedgerEntry } from '../../entities/general-ledger/ledger-entry.entity';
import { LedgerEntryDocument } from '../../entities/general-ledger/ledger-entry-document.entity';
import { LedgerEntryLine } from '../../entities/general-ledger/ledger-entry-line.entity';
import { LedgerFiling } from '../../entities/general-ledger/ledger-filing.entity';
import { LedgerPeriod } from '../../entities/general-ledger/ledger-period.entity';
import { LedgerSettings } from '../../entities/general-ledger/ledger-settings.entity';
import { ReceivedInvoice } from '../../entities/general-ledger/received-invoice.entity';
import { SatConnection } from '../../entities/general-ledger/sat-connection.entity';
import { SatDownload } from '../../entities/general-ledger/sat-download.entity';
import { AccountingModule } from '../accounting/accounting.module';
import { AiModule } from '../ai/ai.module';
import { FinkokEncryptionService } from '../electronic-invoicing/services/finkok-encryption.service';
import { RBACModule } from '../rbac/rbac.module';
import { GeneralLedgerController } from './general-ledger.controller';
import { LedgerAgentController } from './ledger-agent.controller';
import { ReceivedInvoicesController } from './received-invoices.controller';
import { LedgerAgentService } from './services/ledger-agent.service';
import { LedgerAutomationService } from './services/ledger-automation.service';
import { LedgerClosingService } from './services/ledger-closing.service';
import { LedgerEntriesService } from './services/ledger-entries.service';
import { LedgerExpensesService } from './services/ledger-expenses.service';
import { LedgerReportsService } from './services/ledger-reports.service';
import { LedgerSetupService } from './services/ledger-setup.service';
import { LedgerSourceService } from './services/ledger-source.service';
import { ReceivedInvoicesService } from './services/received-invoices.service';
import { SatClientService } from './services/sat-client.service';
import { SatSyncService } from './services/sat-sync.service';

/** Contabilidad: catálogo de cuentas, pólizas y estado de resultados. */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      LedgerAccount,
      LedgerEntry,
      LedgerEntryDocument,
      LedgerEntryLine,
      LedgerFiling,
      LedgerPeriod,
      LedgerSettings,
      ReceivedInvoice,
      SatConnection,
      SatDownload,
    ]),
    RBACModule,
    AccountingModule,
    AiModule,
  ],
  controllers: [LedgerAgentController, ReceivedInvoicesController, GeneralLedgerController],
  providers: [
    LedgerSetupService,
    LedgerSourceService,
    LedgerEntriesService,
    LedgerReportsService,
    LedgerClosingService,
    LedgerExpensesService,
    LedgerAutomationService,
    LedgerAgentService,
    ReceivedInvoicesService,
    SatClientService,
    SatSyncService,
    FinkokEncryptionService,
  ],
})
export class GeneralLedgerModule {}
