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
exports.SendPriceListDto = exports.SendRecipientDto = exports.QueryRecipientsDto = exports.RenderFormatDto = exports.PreviewFormatDto = exports.SaveFormatDto = exports.FormatTurnDto = exports.QueryFormatDto = exports.ExportCurrentListDto = exports.ExportPriceListDto = exports.PublishPriceListVersionDto = exports.ApplyMarginsDto = exports.UpdateVersionRowDto = exports.VersionMarginDto = exports.VersionPriceDto = exports.AddVersionProductDto = exports.QueryVersionProductsDto = exports.QueryVersionSheetDto = exports.UpdateVersionListDto = exports.AddVersionListDto = exports.UpdatePriceListVersionDto = exports.CreatePriceListVersionDto = exports.QueryPriceListVersionsDto = exports.VERSION_SHEET_FILTERS = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const effective_date_util_1 = require("../utils/effective-date.util");
exports.VERSION_SHEET_FILTERS = [
    'all',
    'cost_changed',
    'cost_up',
    'cost_down',
    'price_changed',
    'no_purchase',
    'no_price',
    'cost_pending',
];
class QueryPriceListVersionsDto {
    status;
}
exports.QueryPriceListVersionsDto = QueryPriceListVersionsDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['draft', 'published', 'superseded']),
    __metadata("design:type", String)
], QueryPriceListVersionsDto.prototype, "status", void 0);
class CreatePriceListVersionDto {
    name;
    valid_from;
    valid_from_time;
    valid_to;
    editable_list_ids;
    notes;
}
exports.CreatePriceListVersionDto = CreatePriceListVersionDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreatePriceListVersionDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreatePriceListVersionDto.prototype, "valid_from", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(effective_date_util_1.TIME_PATTERN, { message: 'La hora debe ser HH:mm.' }),
    __metadata("design:type", Object)
], CreatePriceListVersionDto.prototype, "valid_from_time", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreatePriceListVersionDto.prototype, "valid_to", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1, { message: 'Elige al menos una lista.' }),
    (0, class_validator_1.ArrayMaxSize)(200),
    (0, class_validator_1.IsUUID)('all', { each: true }),
    __metadata("design:type", Array)
], CreatePriceListVersionDto.prototype, "editable_list_ids", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], CreatePriceListVersionDto.prototype, "notes", void 0);
class UpdatePriceListVersionDto {
    name;
    valid_from;
    valid_from_time;
    valid_to;
    notes;
}
exports.UpdatePriceListVersionDto = UpdatePriceListVersionDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(1),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], UpdatePriceListVersionDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", Object)
], UpdatePriceListVersionDto.prototype, "valid_from", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(effective_date_util_1.TIME_PATTERN, { message: 'La hora debe ser HH:mm.' }),
    __metadata("design:type", Object)
], UpdatePriceListVersionDto.prototype, "valid_from_time", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", Object)
], UpdatePriceListVersionDto.prototype, "valid_to", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", Object)
], UpdatePriceListVersionDto.prototype, "notes", void 0);
class AddVersionListDto {
    price_list_id;
    name;
    margin_percent;
}
exports.AddVersionListDto = AddVersionListDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)('all'),
    __metadata("design:type", String)
], AddVersionListDto.prototype, "price_list_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(1),
    (0, class_validator_1.MaxLength)(255),
    __metadata("design:type", String)
], AddVersionListDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(-100),
    (0, class_validator_1.Max)(999.99),
    __metadata("design:type", Object)
], AddVersionListDto.prototype, "margin_percent", void 0);
class UpdateVersionListDto {
    name;
    margin_percent;
}
exports.UpdateVersionListDto = UpdateVersionListDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(1),
    (0, class_validator_1.MaxLength)(255),
    __metadata("design:type", String)
], UpdateVersionListDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(-100),
    (0, class_validator_1.Max)(999.99),
    __metadata("design:type", Object)
], UpdateVersionListDto.prototype, "margin_percent", void 0);
class QueryVersionSheetDto {
    page;
    limit;
    search;
    filter;
}
exports.QueryVersionSheetDto = QueryVersionSheetDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], QueryVersionSheetDto.prototype, "page", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], QueryVersionSheetDto.prototype, "limit", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], QueryVersionSheetDto.prototype, "search", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(exports.VERSION_SHEET_FILTERS),
    __metadata("design:type", String)
], QueryVersionSheetDto.prototype, "filter", void 0);
class QueryVersionProductsDto {
    search;
}
exports.QueryVersionProductsDto = QueryVersionProductsDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], QueryVersionProductsDto.prototype, "search", void 0);
class AddVersionProductDto {
    product_id;
}
exports.AddVersionProductDto = AddVersionProductDto;
__decorate([
    (0, class_validator_1.IsUUID)('all'),
    __metadata("design:type", String)
], AddVersionProductDto.prototype, "product_id", void 0);
class VersionPriceDto {
    price_list_id;
    product_uom_id;
    price;
}
exports.VersionPriceDto = VersionPriceDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], VersionPriceDto.prototype, "price_list_id", void 0);
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], VersionPriceDto.prototype, "product_uom_id", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], VersionPriceDto.prototype, "price", void 0);
class VersionMarginDto {
    price_list_id;
    margin_percent;
}
exports.VersionMarginDto = VersionMarginDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], VersionMarginDto.prototype, "price_list_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(-100),
    (0, class_validator_1.Max)(999.99),
    __metadata("design:type", Object)
], VersionMarginDto.prototype, "margin_percent", void 0);
class UpdateVersionRowDto {
    note;
    cost_unit;
    cost_divisor;
    source_value;
    margins;
    average_cost;
    cost_1;
    cost_2;
    prices;
}
exports.UpdateVersionRowDto = UpdateVersionRowDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(160),
    __metadata("design:type", Object)
], UpdateVersionRowDto.prototype, "note", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(40),
    __metadata("design:type", Object)
], UpdateVersionRowDto.prototype, "cost_unit", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 4 }),
    (0, class_validator_1.Min)(0.0001),
    (0, class_validator_1.Max)(99999),
    __metadata("design:type", Number)
], UpdateVersionRowDto.prototype, "cost_divisor", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 4 }),
    (0, class_validator_1.Min)(0.0001),
    (0, class_validator_1.Max)(99999),
    __metadata("design:type", Number)
], UpdateVersionRowDto.prototype, "source_value", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(200),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => VersionMarginDto),
    __metadata("design:type", Array)
], UpdateVersionRowDto.prototype, "margins", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Object)
], UpdateVersionRowDto.prototype, "average_cost", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Object)
], UpdateVersionRowDto.prototype, "cost_1", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Object)
], UpdateVersionRowDto.prototype, "cost_2", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(60),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => VersionPriceDto),
    __metadata("design:type", Array)
], UpdateVersionRowDto.prototype, "prices", void 0);
class ApplyMarginsDto {
    list_ids;
    overwrite_manual;
}
exports.ApplyMarginsDto = ApplyMarginsDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(200),
    (0, class_validator_1.IsUUID)('all', { each: true }),
    __metadata("design:type", Array)
], ApplyMarginsDto.prototype, "list_ids", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Boolean)
], ApplyMarginsDto.prototype, "overwrite_manual", void 0);
class PublishPriceListVersionDto {
    valid_from;
    valid_from_time;
    valid_to;
}
exports.PublishPriceListVersionDto = PublishPriceListVersionDto;
__decorate([
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], PublishPriceListVersionDto.prototype, "valid_from", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(effective_date_util_1.TIME_PATTERN, { message: 'La hora debe ser HH:mm.' }),
    __metadata("design:type", Object)
], PublishPriceListVersionDto.prototype, "valid_from_time", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", Object)
], PublishPriceListVersionDto.prototype, "valid_to", void 0);
class ExportPriceListDto {
    list_id;
    format;
}
exports.ExportPriceListDto = ExportPriceListDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], ExportPriceListDto.prototype, "list_id", void 0);
__decorate([
    (0, class_validator_1.IsIn)(['pdf', 'xlsx']),
    __metadata("design:type", String)
], ExportPriceListDto.prototype, "format", void 0);
class ExportCurrentListDto {
    format;
    customer_id;
}
exports.ExportCurrentListDto = ExportCurrentListDto;
__decorate([
    (0, class_validator_1.IsIn)(['pdf', 'xlsx']),
    __metadata("design:type", String)
], ExportCurrentListDto.prototype, "format", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumberString)({ no_symbols: true }),
    __metadata("design:type", String)
], ExportCurrentListDto.prototype, "customer_id", void 0);
class QueryFormatDto {
    customer_id;
}
exports.QueryFormatDto = QueryFormatDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumberString)({ no_symbols: true }),
    __metadata("design:type", String)
], QueryFormatDto.prototype, "customer_id", void 0);
class FormatTurnDto extends QueryFormatDto {
    message;
    history;
    layout;
}
exports.FormatTurnDto = FormatTurnDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(4000),
    __metadata("design:type", String)
], FormatTurnDto.prototype, "message", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100000),
    __metadata("design:type", String)
], FormatTurnDto.prototype, "history", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(600000),
    __metadata("design:type", String)
], FormatTurnDto.prototype, "layout", void 0);
class SaveFormatDto extends QueryFormatDto {
    layout;
    instructions;
}
exports.SaveFormatDto = SaveFormatDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(600000),
    __metadata("design:type", String)
], SaveFormatDto.prototype, "layout", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(20000),
    __metadata("design:type", String)
], SaveFormatDto.prototype, "instructions", void 0);
class PreviewFormatDto extends QueryFormatDto {
    layout;
}
exports.PreviewFormatDto = PreviewFormatDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], PreviewFormatDto.prototype, "layout", void 0);
class RenderFormatDto extends PreviewFormatDto {
    format;
}
exports.RenderFormatDto = RenderFormatDto;
__decorate([
    (0, class_validator_1.IsIn)(['pdf', 'xlsx']),
    __metadata("design:type", String)
], RenderFormatDto.prototype, "format", void 0);
class QueryRecipientsDto {
    search;
}
exports.QueryRecipientsDto = QueryRecipientsDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], QueryRecipientsDto.prototype, "search", void 0);
class SendRecipientDto {
    customer_id;
    email;
}
exports.SendRecipientDto = SendRecipientDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumberString)({ no_symbols: true }),
    __metadata("design:type", String)
], SendRecipientDto.prototype, "customer_id", void 0);
__decorate([
    (0, class_validator_1.IsEmail)(),
    (0, class_validator_1.MaxLength)(255),
    __metadata("design:type", String)
], SendRecipientDto.prototype, "email", void 0);
class SendPriceListDto {
    formats;
    recipients;
    subject;
    message;
}
exports.SendPriceListDto = SendPriceListDto;
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(4),
    (0, class_validator_1.IsIn)(['pdf', 'xlsx'], { each: true }),
    __metadata("design:type", Array)
], SendPriceListDto.prototype, "formats", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(200),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => SendRecipientDto),
    __metadata("design:type", Array)
], SendPriceListDto.prototype, "recipients", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], SendPriceListDto.prototype, "subject", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", String)
], SendPriceListDto.prototype, "message", void 0);
//# sourceMappingURL=price-list-version.dto.js.map