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
exports.AgentPublishDto = exports.AgentPurchaseCostDto = exports.AgentPullCostsDto = exports.AgentVersionDto = exports.AgentPricesDto = exports.AgentPriceDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const price_list_version_dto_1 = require("./price-list-version.dto");
const effective_date_util_1 = require("../utils/effective-date.util");
const purchase_cost_dto_1 = require("./purchase-cost.dto");
class AgentPriceDto extends price_list_version_dto_1.VersionPriceDto {
    product_id;
}
exports.AgentPriceDto = AgentPriceDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AgentPriceDto.prototype, "product_id", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.0001, { message: 'El precio debe ser mayor a cero' }),
    (0, class_validator_1.Max)(99999999),
    __metadata("design:type", Number)
], AgentPriceDto.prototype, "price", void 0);
class AgentPricesDto {
    prices;
}
exports.AgentPricesDto = AgentPricesDto;
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ArrayMaxSize)(400),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => AgentPriceDto),
    __metadata("design:type", Array)
], AgentPricesDto.prototype, "prices", void 0);
class AgentVersionDto {
    version_id;
}
exports.AgentVersionDto = AgentVersionDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AgentVersionDto.prototype, "version_id", void 0);
class AgentPullCostsDto extends AgentVersionDto {
    product_ids;
}
exports.AgentPullCostsDto = AgentPullCostsDto;
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ArrayMaxSize)(60),
    (0, class_validator_1.IsUUID)('all', { each: true }),
    __metadata("design:type", Array)
], AgentPullCostsDto.prototype, "product_ids", void 0);
class AgentPurchaseCostDto extends purchase_cost_dto_1.SavePurchaseCostDto {
    product_id;
}
exports.AgentPurchaseCostDto = AgentPurchaseCostDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AgentPurchaseCostDto.prototype, "product_id", void 0);
class AgentPublishDto extends AgentVersionDto {
    valid_from;
    valid_from_time;
    valid_to;
    signature;
}
exports.AgentPublishDto = AgentPublishDto;
__decorate([
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], AgentPublishDto.prototype, "valid_from", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(effective_date_util_1.TIME_PATTERN),
    __metadata("design:type", Object)
], AgentPublishDto.prototype, "valid_from_time", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", Object)
], AgentPublishDto.prototype, "valid_to", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(40),
    __metadata("design:type", String)
], AgentPublishDto.prototype, "signature", void 0);
//# sourceMappingURL=price-agent.dto.js.map