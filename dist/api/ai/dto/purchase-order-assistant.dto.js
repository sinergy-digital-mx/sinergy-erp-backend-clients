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
exports.PurchaseOrderAssistantLearnDto = exports.PurchaseAssistantLearnItemDto = exports.PurchaseOrderAssistantReviewDto = exports.PurchaseOrderAssistantTurnDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class PurchaseOrderAssistantTurnDto {
    message;
    history;
    draft;
    vendor_id;
    billing_branch_id;
}
exports.PurchaseOrderAssistantTurnDto = PurchaseOrderAssistantTurnDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(4000),
    __metadata("design:type", String)
], PurchaseOrderAssistantTurnDto.prototype, "message", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(60000),
    __metadata("design:type", String)
], PurchaseOrderAssistantTurnDto.prototype, "history", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200000),
    __metadata("design:type", String)
], PurchaseOrderAssistantTurnDto.prototype, "draft", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(36),
    __metadata("design:type", String)
], PurchaseOrderAssistantTurnDto.prototype, "vendor_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(36),
    __metadata("design:type", String)
], PurchaseOrderAssistantTurnDto.prototype, "billing_branch_id", void 0);
class PurchaseOrderAssistantReviewDto {
    vendor_id;
    product_ids;
    invoice_numbers;
}
exports.PurchaseOrderAssistantReviewDto = PurchaseOrderAssistantReviewDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], PurchaseOrderAssistantReviewDto.prototype, "vendor_id", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(200),
    (0, class_validator_1.IsUUID)(undefined, { each: true }),
    __metadata("design:type", Array)
], PurchaseOrderAssistantReviewDto.prototype, "product_ids", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(20),
    (0, class_validator_1.IsString)({ each: true }),
    (0, class_validator_1.MaxLength)(60, { each: true }),
    __metadata("design:type", Array)
], PurchaseOrderAssistantReviewDto.prototype, "invoice_numbers", void 0);
class PurchaseAssistantLearnItemDto {
    ref;
    code;
    product_id;
}
exports.PurchaseAssistantLearnItemDto = PurchaseAssistantLearnItemDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(255),
    __metadata("design:type", String)
], PurchaseAssistantLearnItemDto.prototype, "ref", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], PurchaseAssistantLearnItemDto.prototype, "code", void 0);
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], PurchaseAssistantLearnItemDto.prototype, "product_id", void 0);
class PurchaseOrderAssistantLearnDto {
    vendor_id;
    items;
}
exports.PurchaseOrderAssistantLearnDto = PurchaseOrderAssistantLearnDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], PurchaseOrderAssistantLearnDto.prototype, "vendor_id", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(200),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => PurchaseAssistantLearnItemDto),
    __metadata("design:type", Array)
], PurchaseOrderAssistantLearnDto.prototype, "items", void 0);
//# sourceMappingURL=purchase-order-assistant.dto.js.map