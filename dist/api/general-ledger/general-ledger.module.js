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
const ledger_account_entity_1 = require("../../entities/general-ledger/ledger-account.entity");
const ledger_entry_entity_1 = require("../../entities/general-ledger/ledger-entry.entity");
const ledger_entry_document_entity_1 = require("../../entities/general-ledger/ledger-entry-document.entity");
const ledger_entry_line_entity_1 = require("../../entities/general-ledger/ledger-entry-line.entity");
const ledger_period_entity_1 = require("../../entities/general-ledger/ledger-period.entity");
const ledger_settings_entity_1 = require("../../entities/general-ledger/ledger-settings.entity");
const accounting_module_1 = require("../accounting/accounting.module");
const rbac_module_1 = require("../rbac/rbac.module");
const general_ledger_controller_1 = require("./general-ledger.controller");
const ledger_entries_service_1 = require("./services/ledger-entries.service");
const ledger_reports_service_1 = require("./services/ledger-reports.service");
const ledger_setup_service_1 = require("./services/ledger-setup.service");
const ledger_source_service_1 = require("./services/ledger-source.service");
let GeneralLedgerModule = class GeneralLedgerModule {
};
exports.GeneralLedgerModule = GeneralLedgerModule;
exports.GeneralLedgerModule = GeneralLedgerModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                ledger_account_entity_1.LedgerAccount,
                ledger_entry_entity_1.LedgerEntry,
                ledger_entry_document_entity_1.LedgerEntryDocument,
                ledger_entry_line_entity_1.LedgerEntryLine,
                ledger_period_entity_1.LedgerPeriod,
                ledger_settings_entity_1.LedgerSettings,
            ]),
            rbac_module_1.RBACModule,
            accounting_module_1.AccountingModule,
        ],
        controllers: [general_ledger_controller_1.GeneralLedgerController],
        providers: [ledger_setup_service_1.LedgerSetupService, ledger_source_service_1.LedgerSourceService, ledger_entries_service_1.LedgerEntriesService, ledger_reports_service_1.LedgerReportsService],
    })
], GeneralLedgerModule);
//# sourceMappingURL=general-ledger.module.js.map