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
exports.SalesOrderAssistantLearnDto = exports.AssistantLearnItemDto = exports.SalesOrderAssistantUnitsDto = exports.SalesOrderAssistantTurnDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class SalesOrderAssistantTurnDto {
    message;
    history;
    lines;
    customer_id;
    billing_branch_id;
    notes;
}
exports.SalesOrderAssistantTurnDto = SalesOrderAssistantTurnDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(4000),
    __metadata("design:type", String)
], SalesOrderAssistantTurnDto.prototype, "message", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(60000),
    __metadata("design:type", String)
], SalesOrderAssistantTurnDto.prototype, "history", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120000),
    __metadata("design:type", String)
], SalesOrderAssistantTurnDto.prototype, "lines", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(64),
    __metadata("design:type", String)
], SalesOrderAssistantTurnDto.prototype, "customer_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(36),
    __metadata("design:type", String)
], SalesOrderAssistantTurnDto.prototype, "billing_branch_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], SalesOrderAssistantTurnDto.prototype, "notes", void 0);
class SalesOrderAssistantUnitsDto {
    customer_id;
    product_ids;
}
exports.SalesOrderAssistantUnitsDto = SalesOrderAssistantUnitsDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(64),
    __metadata("design:type", String)
], SalesOrderAssistantUnitsDto.prototype, "customer_id", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(200),
    (0, class_validator_1.IsString)({ each: true }),
    (0, class_validator_1.MaxLength)(36, { each: true }),
    __metadata("design:type", Array)
], SalesOrderAssistantUnitsDto.prototype, "product_ids", void 0);
class AssistantLearnItemDto {
    ref;
    product_id;
}
exports.AssistantLearnItemDto = AssistantLearnItemDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(255),
    __metadata("design:type", String)
], AssistantLearnItemDto.prototype, "ref", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(36),
    __metadata("design:type", String)
], AssistantLearnItemDto.prototype, "product_id", void 0);
class SalesOrderAssistantLearnDto {
    customer_id;
    items;
}
exports.SalesOrderAssistantLearnDto = SalesOrderAssistantLearnDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(64),
    __metadata("design:type", String)
], SalesOrderAssistantLearnDto.prototype, "customer_id", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => AssistantLearnItemDto),
    __metadata("design:type", Array)
], SalesOrderAssistantLearnDto.prototype, "items", void 0);
//# sourceMappingURL=sales-order-assistant.dto.js.map