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
exports.CloseUnitReturnDto = exports.ApproveStopDto = exports.ApproveStopLineDto = exports.QueryUnitReturnStatsDto = exports.QueryUnitReturnsDto = exports.UNIT_RETURN_LIST_STATUSES = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const shipping_stop_entity_1 = require("../../../entities/logistics/shipping-stop.entity");
const shipping_stop_line_entity_1 = require("../../../entities/logistics/shipping-stop-line.entity");
exports.UNIT_RETURN_LIST_STATUSES = ['pending', 'closed', 'all'];
class QueryUnitReturnsDto {
    status;
    billing_branch_id;
    driver_id;
    date_from;
    date_to;
    page;
    limit;
}
exports.QueryUnitReturnsDto = QueryUnitReturnsDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)([...exports.UNIT_RETURN_LIST_STATUSES]),
    __metadata("design:type", String)
], QueryUnitReturnsDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], QueryUnitReturnsDto.prototype, "billing_branch_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], QueryUnitReturnsDto.prototype, "driver_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], QueryUnitReturnsDto.prototype, "date_from", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], QueryUnitReturnsDto.prototype, "date_to", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], QueryUnitReturnsDto.prototype, "page", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], QueryUnitReturnsDto.prototype, "limit", void 0);
class QueryUnitReturnStatsDto {
    billing_branch_id;
}
exports.QueryUnitReturnStatsDto = QueryUnitReturnStatsDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], QueryUnitReturnStatsDto.prototype, "billing_branch_id", void 0);
class ApproveStopLineDto {
    sales_order_detail_id;
    delivered_quantity;
    returned_good_quantity;
    returned_damaged_quantity;
    pending_action;
    reason;
    reason_notes;
}
exports.ApproveStopLineDto = ApproveStopLineDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], ApproveStopLineDto.prototype, "sales_order_detail_id", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], ApproveStopLineDto.prototype, "delivered_quantity", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], ApproveStopLineDto.prototype, "returned_good_quantity", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], ApproveStopLineDto.prototype, "returned_damaged_quantity", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)([...shipping_stop_line_entity_1.STOP_LINE_PENDING_ACTIONS]),
    __metadata("design:type", Object)
], ApproveStopLineDto.prototype, "pending_action", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)([...shipping_stop_entity_1.STOP_DELIVERY_REASONS]),
    __metadata("design:type", Object)
], ApproveStopLineDto.prototype, "reason", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", Object)
], ApproveStopLineDto.prototype, "reason_notes", void 0);
class ApproveStopDto {
    status;
    notes;
    lines;
}
exports.ApproveStopDto = ApproveStopDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: shipping_stop_entity_1.STOP_DELIVERY_STATUSES }),
    (0, class_validator_1.IsIn)([...shipping_stop_entity_1.STOP_DELIVERY_STATUSES]),
    __metadata("design:type", String)
], ApproveStopDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", Object)
], ApproveStopDto.prototype, "notes", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(500),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => ApproveStopLineDto),
    __metadata("design:type", Array)
], ApproveStopDto.prototype, "lines", void 0);
class CloseUnitReturnDto {
    notes;
}
exports.CloseUnitReturnDto = CloseUnitReturnDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", Object)
], CloseUnitReturnDto.prototype, "notes", void 0);
//# sourceMappingURL=unit-return.dto.js.map