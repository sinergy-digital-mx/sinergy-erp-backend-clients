"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RefundZipDto = exports.PayablesExportDto = exports.BankEntriesDto = exports.BankLinkDto = exports.BankOptionsDto = exports.BankLedgerAccountDto = exports.BankPeriodDto = exports.LedgerAgentConfirmDto = exports.LedgerAgentTurnDto = exports.AccountMovementsDto = exports.StatementQueryDto = exports.SaveAccountDto = exports.SaveExpensesDto = exports.DismissReceivedDto = exports.ReceivedUuidsDto = exports.SatConnectionOptionsDto = exports.SatConnectionDto = exports.SatFileDto = exports.RemoveFilingDto = exports.FilingDto = exports.TaxProfileDto = exports.RepeatEntryDto = exports.SettingsDto = exports.CancelEntryDto = exports.AgentPostDto = exports.AgentCancelDto = exports.AgentEntryIdDto = exports.AgentEntryDto = exports.PostEntriesDto = exports.SaveEntryDto = exports.EntryLineDto = exports.QueryEntriesDto = exports.GenerateEntriesDto = exports.PeriodDto = exports.FiscalQueryDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const agent_dto_1 = require("../../ai/dto/agent.dto");
const PERIOD = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const ENTRY_TYPES = ['journal', 'income', 'expense'];
class FiscalQueryDto {
    fiscal_configuration_id;
}
exports.FiscalQueryDto = FiscalQueryDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], FiscalQueryDto.prototype, "fiscal_configuration_id", void 0);
class PeriodDto extends FiscalQueryDto {
    period;
}
exports.PeriodDto = PeriodDto;
__decorate([
    (0, class_validator_1.Matches)(PERIOD, { message: 'El periodo debe tener el formato AAAA-MM' }),
    __metadata("design:type", String)
], PeriodDto.prototype, "period", void 0);
class GenerateEntriesDto extends PeriodDto {
    rules;
}
exports.GenerateEntriesDto = GenerateEntriesDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], GenerateEntriesDto.prototype, "rules", void 0);
class QueryEntriesDto extends PeriodDto {
    type;
    status;
    search;
    page = 1;
    limit = 25;
}
exports.QueryEntriesDto = QueryEntriesDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(ENTRY_TYPES),
    __metadata("design:type", String)
], QueryEntriesDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['draft', 'posted', 'cancelled']),
    __metadata("design:type", String)
], QueryEntriesDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], QueryEntriesDto.prototype, "search", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], QueryEntriesDto.prototype, "page", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], QueryEntriesDto.prototype, "limit", void 0);
class EntryLineDto {
    account_id;
    reference;
    description;
    debit;
    credit;
    billing_branch_id;
}
exports.EntryLineDto = EntryLineDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], EntryLineDto.prototype, "account_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(60),
    __metadata("design:type", Object)
], EntryLineDto.prototype, "reference", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", Object)
], EntryLineDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], EntryLineDto.prototype, "debit", void 0);
__decorate([
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], EntryLineDto.prototype, "credit", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", Object)
], EntryLineDto.prototype, "billing_branch_id", void 0);
class SaveEntryDto extends FiscalQueryDto {
    type;
    date;
    concept;
    lines;
}
exports.SaveEntryDto = SaveEntryDto;
__decorate([
    (0, class_validator_1.IsIn)(ENTRY_TYPES),
    __metadata("design:type", String)
], SaveEntryDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.Matches)(DATE, { message: 'La fecha no es válida' }),
    __metadata("design:type", String)
], SaveEntryDto.prototype, "date", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 200),
    __metadata("design:type", String)
], SaveEntryDto.prototype, "concept", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(2, { message: 'La póliza necesita al menos dos movimientos' }),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => EntryLineDto),
    __metadata("design:type", Array)
], SaveEntryDto.prototype, "lines", void 0);
class PostEntriesDto extends FiscalQueryDto {
    ids;
}
exports.PostEntriesDto = PostEntriesDto;
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.IsUUID)(undefined, { each: true }),
    __metadata("design:type", Array)
], PostEntriesDto.prototype, "ids", void 0);
class AgentEntryDto extends SaveEntryDto {
    entry_id;
}
exports.AgentEntryDto = AgentEntryDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AgentEntryDto.prototype, "entry_id", void 0);
class AgentEntryIdDto extends FiscalQueryDto {
    entry_id;
}
exports.AgentEntryIdDto = AgentEntryIdDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AgentEntryIdDto.prototype, "entry_id", void 0);
class AgentCancelDto extends AgentEntryIdDto {
    reason;
}
exports.AgentCancelDto = AgentCancelDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(3, 200),
    __metadata("design:type", String)
], AgentCancelDto.prototype, "reason", void 0);
class AgentPostDto extends PostEntriesDto {
}
exports.AgentPostDto = AgentPostDto;
__decorate([
    (0, class_validator_1.ArrayMaxSize)(200),
    __metadata("design:type", Array)
], AgentPostDto.prototype, "ids", void 0);
class CancelEntryDto {
    reason;
}
exports.CancelEntryDto = CancelEntryDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(3, 200),
    __metadata("design:type", String)
], CancelEntryDto.prototype, "reason", void 0);
class SettingsDto extends FiscalQueryDto {
    cost_method;
    numbering;
    customer_accounts;
    vendor_accounts;
    accounts;
    rules;
    auto_generate;
}
exports.SettingsDto = SettingsDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['purchases', 'inventory']),
    __metadata("design:type", String)
], SettingsDto.prototype, "cost_method", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['month', 'year']),
    __metadata("design:type", String)
], SettingsDto.prototype, "numbering", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['individual', 'single']),
    __metadata("design:type", String)
], SettingsDto.prototype, "customer_accounts", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['individual', 'single']),
    __metadata("design:type", String)
], SettingsDto.prototype, "vendor_accounts", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], SettingsDto.prototype, "accounts", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], SettingsDto.prototype, "rules", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], SettingsDto.prototype, "auto_generate", void 0);
class RepeatEntryDto {
    repeat;
}
exports.RepeatEntryDto = RepeatEntryDto;
__decorate([
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], RepeatEntryDto.prototype, "repeat", void 0);
class TaxProfileDto extends FiscalQueryDto {
    year;
    profit_coefficient;
    tax_losses;
    vat_credit;
}
exports.TaxProfileDto = TaxProfileDto;
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(2000),
    (0, class_validator_1.Max)(2100),
    __metadata("design:type", Number)
], TaxProfileDto.prototype, "year", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((dto) => dto.profit_coefficient !== null),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 4 }),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(1, { message: 'El coeficiente va de 0 a 1, por ejemplo 0.0850' }),
    __metadata("design:type", Object)
], TaxProfileDto.prototype, "profit_coefficient", void 0);
__decorate([
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], TaxProfileDto.prototype, "tax_losses", void 0);
__decorate([
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], TaxProfileDto.prototype, "vat_credit", void 0);
const FILING_KINDS = ['monthly_taxes', 'diot', 'catalog', 'trial_balance', 'annual'];
class FilingDto extends PeriodDto {
    kind;
    filed_on;
    reference;
    amount;
}
exports.FilingDto = FilingDto;
__decorate([
    (0, class_validator_1.IsIn)(FILING_KINDS),
    __metadata("design:type", String)
], FilingDto.prototype, "kind", void 0);
__decorate([
    (0, class_validator_1.Matches)(DATE, { message: 'La fecha no es válida' }),
    __metadata("design:type", String)
], FilingDto.prototype, "filed_on", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(60),
    __metadata("design:type", Object)
], FilingDto.prototype, "reference", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Object)
], FilingDto.prototype, "amount", void 0);
class RemoveFilingDto extends PeriodDto {
    kind;
}
exports.RemoveFilingDto = RemoveFilingDto;
__decorate([
    (0, class_validator_1.IsIn)(FILING_KINDS),
    __metadata("design:type", String)
], RemoveFilingDto.prototype, "kind", void 0);
class SatFileDto extends PeriodDto {
    kind;
    request_type;
    request_number;
}
exports.SatFileDto = SatFileDto;
__decorate([
    (0, class_validator_1.IsIn)(['catalog', 'trial_balance', 'diot', 'entries']),
    __metadata("design:type", String)
], SatFileDto.prototype, "kind", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((dto) => dto.kind === 'entries'),
    (0, class_validator_1.IsIn)(['AF', 'FC', 'DE', 'CO'], { message: 'Elige por qué pidió el SAT las pólizas' }),
    __metadata("design:type", String)
], SatFileDto.prototype, "request_type", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((dto) => dto.kind === 'entries'),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(20),
    __metadata("design:type", String)
], SatFileDto.prototype, "request_number", void 0);
const formBoolean = ({ obj, key }) => String(obj[key]) === 'true';
class SatConnectionDto extends FiscalQueryDto {
    password;
    since;
    auto_draft;
}
exports.SatConnectionDto = SatConnectionDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 200, { message: 'Escribe la contraseña de la e.firma' }),
    __metadata("design:type", String)
], SatConnectionDto.prototype, "password", void 0);
__decorate([
    (0, class_validator_1.Matches)(DATE, { message: 'Elige desde qué día traer facturas' }),
    __metadata("design:type", String)
], SatConnectionDto.prototype, "since", void 0);
__decorate([
    (0, class_transformer_1.Transform)(formBoolean),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], SatConnectionDto.prototype, "auto_draft", void 0);
class SatConnectionOptionsDto extends FiscalQueryDto {
    auto_draft;
}
exports.SatConnectionOptionsDto = SatConnectionOptionsDto;
__decorate([
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], SatConnectionOptionsDto.prototype, "auto_draft", void 0);
class ReceivedUuidsDto extends FiscalQueryDto {
    uuids;
}
exports.ReceivedUuidsDto = ReceivedUuidsDto;
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ArrayMaxSize)(60, { message: 'Elige hasta 60 facturas a la vez' }),
    (0, class_validator_1.IsUUID)(undefined, { each: true }),
    __metadata("design:type", Array)
], ReceivedUuidsDto.prototype, "uuids", void 0);
class DismissReceivedDto extends ReceivedUuidsDto {
    dismissed;
}
exports.DismissReceivedDto = DismissReceivedDto;
__decorate([
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], DismissReceivedDto.prototype, "dismissed", void 0);
class SaveExpensesDto extends FiscalQueryDto {
    items;
}
exports.SaveExpensesDto = SaveExpensesDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(60000),
    __metadata("design:type", String)
], SaveExpensesDto.prototype, "items", void 0);
class SaveAccountDto extends FiscalQueryDto {
    code;
    name;
    parent_id;
    type;
    nature;
    statement_section;
    sat_code;
    is_postable;
    is_active;
}
exports.SaveAccountDto = SaveAccountDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^[A-Za-z0-9][A-Za-z0-9.-]{0,39}$/, { message: 'El código solo admite letras, números, puntos y guiones' }),
    __metadata("design:type", String)
], SaveAccountDto.prototype, "code", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 160),
    __metadata("design:type", String)
], SaveAccountDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", Object)
], SaveAccountDto.prototype, "parent_id", void 0);
__decorate([
    (0, class_validator_1.IsIn)(['asset', 'liability', 'equity', 'income', 'cost', 'expense']),
    __metadata("design:type", String)
], SaveAccountDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsIn)(['debit', 'credit']),
    __metadata("design:type", String)
], SaveAccountDto.prototype, "nature", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)([
        'revenue',
        'returns',
        'cost',
        'operating_expenses',
        'financial_income',
        'financial_expenses',
        'other_income',
        'other_expenses',
        'income_tax',
    ]),
    __metadata("design:type", Object)
], SaveAccountDto.prototype, "statement_section", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(12),
    __metadata("design:type", Object)
], SaveAccountDto.prototype, "sat_code", void 0);
__decorate([
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], SaveAccountDto.prototype, "is_postable", void 0);
__decorate([
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], SaveAccountDto.prototype, "is_active", void 0);
class StatementQueryDto extends FiscalQueryDto {
    year;
    drafts;
}
exports.StatementQueryDto = StatementQueryDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(2000),
    (0, class_validator_1.Max)(2100),
    __metadata("design:type", Number)
], StatementQueryDto.prototype, "year", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['0', '1']),
    __metadata("design:type", String)
], StatementQueryDto.prototype, "drafts", void 0);
class AccountMovementsDto extends StatementQueryDto {
    from_month;
    to_month;
}
exports.AccountMovementsDto = AccountMovementsDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(12),
    __metadata("design:type", Number)
], AccountMovementsDto.prototype, "from_month", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(12),
    __metadata("design:type", Number)
], AccountMovementsDto.prototype, "to_month", void 0);
class LedgerAgentTurnDto extends agent_dto_1.AgentTurnDto {
    fiscal_configuration_id;
    period;
}
exports.LedgerAgentTurnDto = LedgerAgentTurnDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], LedgerAgentTurnDto.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, class_validator_1.Matches)(PERIOD, { message: 'El periodo debe tener el formato AAAA-MM' }),
    __metadata("design:type", String)
], LedgerAgentTurnDto.prototype, "period", void 0);
class LedgerAgentConfirmDto extends agent_dto_1.AgentConfirmDto {
    fiscal_configuration_id;
}
exports.LedgerAgentConfirmDto = LedgerAgentConfirmDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], LedgerAgentConfirmDto.prototype, "fiscal_configuration_id", void 0);
class BankPeriodDto extends PeriodDto {
}
exports.BankPeriodDto = BankPeriodDto;
class BankLedgerAccountDto extends FiscalQueryDto {
    account_id;
}
exports.BankLedgerAccountDto = BankLedgerAccountDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", Object)
], BankLedgerAccountDto.prototype, "account_id", void 0);
class BankOptionsDto extends FiscalQueryDto {
    search;
}
exports.BankOptionsDto = BankOptionsDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], BankOptionsDto.prototype, "search", void 0);
class BankLinkDto extends FiscalQueryDto {
    entry_id;
}
exports.BankLinkDto = BankLinkDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", Object)
], BankLinkDto.prototype, "entry_id", void 0);
class BankEntriesDto extends FiscalQueryDto {
    ids;
    account_id;
    concept;
}
exports.BankEntriesDto = BankEntriesDto;
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ArrayMaxSize)(200, { message: 'Elige hasta 200 movimientos a la vez' }),
    (0, class_validator_1.IsUUID)(undefined, { each: true }),
    __metadata("design:type", Array)
], BankEntriesDto.prototype, "ids", void 0);
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], BankEntriesDto.prototype, "account_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], BankEntriesDto.prototype, "concept", void 0);
class PayablesExportDto extends FiscalQueryDto {
    vendor;
}
exports.PayablesExportDto = PayablesExportDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], PayablesExportDto.prototype, "vendor", void 0);
class RefundZipDto extends PeriodDto {
    ids;
}
exports.RefundZipDto = RefundZipDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(400),
    (0, class_validator_1.IsUUID)(undefined, { each: true }),
    __metadata("design:type", Array)
], RefundZipDto.prototype, "ids", void 0);
//# sourceMappingURL=general-ledger.dto.js.map