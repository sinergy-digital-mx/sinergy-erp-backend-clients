import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BankAccount } from '../../entities/accounting/bank-account.entity';
import { BankMovement } from '../../entities/general-ledger/bank-movement.entity';
import { LedgerAccount } from '../../entities/general-ledger/ledger-account.entity';
import { LedgerEntry } from '../../entities/general-ledger/ledger-entry.entity';
import { LedgerEntryDocument } from '../../entities/general-ledger/ledger-entry-document.entity';
import { LedgerEntryFile } from '../../entities/general-ledger/ledger-entry-file.entity';
import { LedgerEntryLine } from '../../entities/general-ledger/ledger-entry-line.entity';
import { LedgerFiling } from '../../entities/general-ledger/ledger-filing.entity';
import { LedgerPeriod } from '../../entities/general-ledger/ledger-period.entity';
import { LedgerSettings } from '../../entities/general-ledger/ledger-settings.entity';
import { ReceivedInvoice } from '../../entities/general-ledger/received-invoice.entity';
import { SatConnection } from '../../entities/general-ledger/sat-connection.entity';
import { SatDownload } from '../../entities/general-ledger/sat-download.entity';
import { AccountingModule } from '../accounting/accounting.module';
import { AiModule } from '../ai/ai.module';
import { ElectronicInvoicingModule } from '../electronic-invoicing/electronic-invoicing.module';
import { FinkokEncryptionService } from '../electronic-invoicing/services/finkok-encryption.service';
import { S3Service } from '../../common/services/s3.service';
import { RBACModule } from '../rbac/rbac.module';
import { GeneralLedgerController } from './general-ledger.controller';
import { LedgerBanksController } from './ledger-banks.controller';
import { LedgerAgentController } from './ledger-agent.controller';
import { ReceivedInvoicesController } from './received-invoices.controller';
import { LedgerAgentService } from './services/ledger-agent.service';
import { LedgerAutomationService } from './services/ledger-automation.service';
import { LedgerBanksService } from './services/ledger-banks.service';
import { LedgerClosingService } from './services/ledger-closing.service';
import { LedgerEntriesService } from './services/ledger-entries.service';
import { LedgerExpensesService } from './services/ledger-expenses.service';
import { LedgerPayablesService } from './services/ledger-payables.service';
import { LedgerReportsService } from './services/ledger-reports.service';
import { LedgerSetupService } from './services/ledger-setup.service';
import { LedgerSourceService } from './services/ledger-source.service';
import { LedgerSupportService } from './services/ledger-support.service';
import { ReceivedInvoicesService } from './services/received-invoices.service';
import { SatClientService } from './services/sat-client.service';
import { SatSyncService } from './services/sat-sync.service';

/** Contabilidad: catálogo de cuentas, pólizas y estado de resultados. */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      BankAccount,
      BankMovement,
      LedgerAccount,
      LedgerEntry,
      LedgerEntryDocument,
      LedgerEntryFile,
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
    ElectronicInvoicingModule,
  ],
  controllers: [LedgerAgentController, ReceivedInvoicesController, LedgerBanksController, GeneralLedgerController],
  providers: [
    LedgerSetupService,
    LedgerSourceService,
    LedgerEntriesService,
    LedgerReportsService,
    LedgerClosingService,
    LedgerBanksService,
    LedgerPayablesService,
    LedgerSupportService,
    S3Service,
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
