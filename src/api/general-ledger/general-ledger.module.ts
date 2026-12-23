import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LedgerAccount } from '../../entities/general-ledger/ledger-account.entity';
import { LedgerEntry } from '../../entities/general-ledger/ledger-entry.entity';
import { LedgerEntryDocument } from '../../entities/general-ledger/ledger-entry-document.entity';
import { LedgerEntryLine } from '../../entities/general-ledger/ledger-entry-line.entity';
import { LedgerPeriod } from '../../entities/general-ledger/ledger-period.entity';
import { LedgerSettings } from '../../entities/general-ledger/ledger-settings.entity';
import { AccountingModule } from '../accounting/accounting.module';
import { RBACModule } from '../rbac/rbac.module';
import { GeneralLedgerController } from './general-ledger.controller';
import { LedgerEntriesService } from './services/ledger-entries.service';
import { LedgerReportsService } from './services/ledger-reports.service';
import { LedgerSetupService } from './services/ledger-setup.service';
import { LedgerSourceService } from './services/ledger-source.service';

/** Contabilidad: catálogo de cuentas, pólizas y estado de resultados. */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      LedgerAccount,
      LedgerEntry,
      LedgerEntryDocument,
      LedgerEntryLine,
      LedgerPeriod,
      LedgerSettings,
    ]),
    RBACModule,
    AccountingModule,
  ],
  controllers: [GeneralLedgerController],
  providers: [LedgerSetupService, LedgerSourceService, LedgerEntriesService, LedgerReportsService],
})
export class GeneralLedgerModule {}
