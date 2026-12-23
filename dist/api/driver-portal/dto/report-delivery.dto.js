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
exports.ReportDeliveryDto = exports.ReportDeliveryLineDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const shipping_stop_entity_1 = require("../../../entities/logistics/shipping-stop.entity");
class ReportDeliveryLineDto {
    sales_order_detail_id;
    delivered_quantity;
    reason;
    notes;
}
exports.ReportDeliveryLineDto = ReportDeliveryLineDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], ReportDeliveryLineDto.prototype, "sales_order_detail_id", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], ReportDeliveryLineDto.prototype, "delivered_quantity", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)([...shipping_stop_entity_1.STOP_DELIVERY_REASONS]),
    __metadata("design:type", Object)
], ReportDeliveryLineDto.prototype, "reason", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", Object)
], ReportDeliveryLineDto.prototype, "notes", void 0);
class ReportDeliveryDto {
    status;
    reason;
    notes;
    receiver_name;
    lines;
}
exports.ReportDeliveryDto = ReportDeliveryDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: shipping_stop_entity_1.STOP_DELIVERY_STATUSES }),
    (0, class_validator_1.IsIn)([...shipping_stop_entity_1.STOP_DELIVERY_STATUSES]),
    __metadata("design:type", String)
], ReportDeliveryDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: shipping_stop_entity_1.STOP_DELIVERY_REASONS, required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)([...shipping_stop_entity_1.STOP_DELIVERY_REASONS]),
    __metadata("design:type", Object)
], ReportDeliveryDto.prototype, "reason", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", Object)
], ReportDeliveryDto.prototype, "notes", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", Object)
], ReportDeliveryDto.prototype, "receiver_name", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(500),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => ReportDeliveryLineDto),
    __metadata("design:type", Array)
], ReportDeliveryDto.prototype, "lines", void 0);
//# sourceMappingURL=report-delivery.dto.js.map