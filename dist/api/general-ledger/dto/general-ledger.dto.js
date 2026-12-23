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
exports.AccountMovementsDto = exports.StatementQueryDto = exports.SaveAccountDto = exports.SettingsDto = exports.CancelEntryDto = exports.PostEntriesDto = exports.SaveEntryDto = exports.EntryLineDto = exports.QueryEntriesDto = exports.GenerateEntriesDto = exports.PeriodDto = exports.FiscalQueryDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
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
//# sourceMappingURL=general-ledger.dto.js.map