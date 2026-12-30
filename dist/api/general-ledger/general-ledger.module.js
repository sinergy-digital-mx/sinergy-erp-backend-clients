"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeneralLedgerModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const bank_account_entity_1 = require("../../entities/accounting/bank-account.entity");
const bank_movement_entity_1 = require("../../entities/general-ledger/bank-movement.entity");
const ledger_account_entity_1 = require("../../entities/general-ledger/ledger-account.entity");
const ledger_entry_entity_1 = require("../../entities/general-ledger/ledger-entry.entity");
const ledger_entry_document_entity_1 = require("../../entities/general-ledger/ledger-entry-document.entity");
const ledger_entry_file_entity_1 = require("../../entities/general-ledger/ledger-entry-file.entity");
const ledger_entry_line_entity_1 = require("../../entities/general-ledger/ledger-entry-line.entity");
const ledger_filing_entity_1 = require("../../entities/general-ledger/ledger-filing.entity");
const ledger_period_entity_1 = require("../../entities/general-ledger/ledger-period.entity");
const ledger_settings_entity_1 = require("../../entities/general-ledger/ledger-settings.entity");
const received_invoice_entity_1 = require("../../entities/general-ledger/received-invoice.entity");
const sat_connection_entity_1 = require("../../entities/general-ledger/sat-connection.entity");
const sat_download_entity_1 = require("../../entities/general-ledger/sat-download.entity");
const accounting_module_1 = require("../accounting/accounting.module");
const ai_module_1 = require("../ai/ai.module");
const electronic_invoicing_module_1 = require("../electronic-invoicing/electronic-invoicing.module");
const finkok_encryption_service_1 = require("../electronic-invoicing/services/finkok-encryption.service");
const s3_service_1 = require("../../common/services/s3.service");
const rbac_module_1 = require("../rbac/rbac.module");
const general_ledger_controller_1 = require("./general-ledger.controller");
const ledger_banks_controller_1 = require("./ledger-banks.controller");
const ledger_agent_controller_1 = require("./ledger-agent.controller");
const received_invoices_controller_1 = require("./received-invoices.controller");
const ledger_agent_service_1 = require("./services/ledger-agent.service");
const ledger_automation_service_1 = require("./services/ledger-automation.service");
const ledger_banks_service_1 = require("./services/ledger-banks.service");
const ledger_closing_service_1 = require("./services/ledger-closing.service");
const ledger_entries_service_1 = require("./services/ledger-entries.service");
const ledger_expenses_service_1 = require("./services/ledger-expenses.service");
const ledger_payables_service_1 = require("./services/ledger-payables.service");
const ledger_reports_service_1 = require("./services/ledger-reports.service");
const ledger_setup_service_1 = require("./services/ledger-setup.service");
const ledger_source_service_1 = require("./services/ledger-source.service");
const ledger_support_service_1 = require("./services/ledger-support.service");
const received_invoices_service_1 = require("./services/received-invoices.service");
const sat_client_service_1 = require("./services/sat-client.service");
const sat_sync_service_1 = require("./services/sat-sync.service");
let GeneralLedgerModule = class GeneralLedgerModule {
};
exports.GeneralLedgerModule = GeneralLedgerModule;
exports.GeneralLedgerModule = GeneralLedgerModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                bank_account_entity_1.BankAccount,
                bank_movement_entity_1.BankMovement,
                ledger_account_entity_1.LedgerAccount,
                ledger_entry_entity_1.LedgerEntry,
                ledger_entry_document_entity_1.LedgerEntryDocument,
                ledger_entry_file_entity_1.LedgerEntryFile,
                ledger_entry_line_entity_1.LedgerEntryLine,
                ledger_filing_entity_1.LedgerFiling,
                ledger_period_entity_1.LedgerPeriod,
                ledger_settings_entity_1.LedgerSettings,
                received_invoice_entity_1.ReceivedInvoice,
                sat_connection_entity_1.SatConnection,
                sat_download_entity_1.SatDownload,
            ]),
            rbac_module_1.RBACModule,
            accounting_module_1.AccountingModule,
            ai_module_1.AiModule,
            electronic_invoicing_module_1.ElectronicInvoicingModule,
        ],
        controllers: [ledger_agent_controller_1.LedgerAgentController, received_invoices_controller_1.ReceivedInvoicesController, ledger_banks_controller_1.LedgerBanksController, general_ledger_controller_1.GeneralLedgerController],
        providers: [
            ledger_setup_service_1.LedgerSetupService,
            ledger_source_service_1.LedgerSourceService,
            ledger_entries_service_1.LedgerEntriesService,
            ledger_reports_service_1.LedgerReportsService,
            ledger_closing_service_1.LedgerClosingService,
            ledger_banks_service_1.LedgerBanksService,
            ledger_payables_service_1.LedgerPayablesService,
            ledger_support_service_1.LedgerSupportService,
            s3_service_1.S3Service,
            ledger_expenses_service_1.LedgerExpensesService,
            ledger_automation_service_1.LedgerAutomationService,
            ledger_agent_service_1.LedgerAgentService,
            received_invoices_service_1.ReceivedInvoicesService,
            sat_client_service_1.SatClientService,
            sat_sync_service_1.SatSyncService,
            finkok_encryption_service_1.FinkokEncryptionService,
        ],
    })
], GeneralLedgerModule);
//# sourceMappingURL=general-ledger.module.js.map