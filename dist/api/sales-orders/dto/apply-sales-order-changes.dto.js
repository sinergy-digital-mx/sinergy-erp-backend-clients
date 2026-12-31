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
exports.ApplySalesOrderChangesDto = exports.ChangeNoticeGroupDto = exports.ChangedSalesOrderLineDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const create_sales_order_dto_1 = require("./create-sales-order.dto");
const update_sales_order_line_item_dto_1 = require("./update-sales-order-line-item.dto");
class ChangedSalesOrderLineDto extends update_sales_order_line_item_dto_1.UpdateSalesOrderLineItemDto {
    id;
}
exports.ChangedSalesOrderLineDto = ChangedSalesOrderLineDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], ChangedSalesOrderLineDto.prototype, "id", void 0);
class ChangeNoticeGroupDto {
    id;
    name;
}
exports.ChangeNoticeGroupDto = ChangeNoticeGroupDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], ChangeNoticeGroupDto.prototype, "id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], ChangeNoticeGroupDto.prototype, "name", void 0);
class ApplySalesOrderChangesDto {
    customer_id;
    delivery_document;
    delivery_payment;
    expected_delivery_date;
    expected_delivery_time;
    notes;
    added;
    updated;
    removed;
    notify_group;
}
exports.ApplySalesOrderChangesDto = ApplySalesOrderChangesDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], ApplySalesOrderChangesDto.prototype, "customer_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['invoice', 'remission', null]),
    __metadata("design:type", Object)
], ApplySalesOrderChangesDto.prototype, "delivery_document", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['cash', 'transfer', 'credit', null]),
    __metadata("design:type", Object)
], ApplySalesOrderChangesDto.prototype, "delivery_payment", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], ApplySalesOrderChangesDto.prototype, "expected_delivery_date", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Hora de entrega HH:mm. Vacío o null la quita.', nullable: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' && value.trim() === '' ? null : value)),
    (0, class_validator_1.ValidateIf)((_, value) => value !== null),
    (0, class_validator_1.Matches)(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, { message: 'La hora de entrega no es válida.' }),
    __metadata("design:type", Object)
], ApplySalesOrderChangesDto.prototype, "expected_delivery_time", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, value) => value !== null),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(5000),
    __metadata("design:type", Object)
], ApplySalesOrderChangesDto.prototype, "notes", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(500),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => create_sales_order_dto_1.CreateSalesOrderLineItemDto),
    __metadata("design:type", Array)
], ApplySalesOrderChangesDto.prototype, "added", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(500),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => ChangedSalesOrderLineDto),
    __metadata("design:type", Array)
], ApplySalesOrderChangesDto.prototype, "updated", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(500),
    (0, class_validator_1.IsUUID)(undefined, { each: true }),
    __metadata("design:type", Array)
], ApplySalesOrderChangesDto.prototype, "removed", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => ChangeNoticeGroupDto),
    __metadata("design:type", ChangeNoticeGroupDto)
], ApplySalesOrderChangesDto.prototype, "notify_group", void 0);
//# sourceMappingURL=apply-sales-order-changes.dto.js.map