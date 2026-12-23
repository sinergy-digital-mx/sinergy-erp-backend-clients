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
exports.AssignFreightListDto = exports.SaveFreightListDto = exports.FreightTierDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class FreightTierDto {
    pieces;
    price;
}
exports.FreightTierDto = FreightTierDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 2, description: 'Desde cuántas piezas aplica.' }),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], FreightTierDto.prototype, "pieces", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1066.27, description: 'Flete por pieza, con IVA incluido.' }),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], FreightTierDto.prototype, "price", void 0);
class SaveFreightListDto {
    name;
    tiers;
    is_active;
}
exports.SaveFreightListDto = SaveFreightListDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Cubiertas B.C.N. 2026' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], SaveFreightListDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [FreightTierDto] }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ArrayMaxSize)(200),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => FreightTierDto),
    __metadata("design:type", Array)
], SaveFreightListDto.prototype, "tiers", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], SaveFreightListDto.prototype, "is_active", void 0);
class AssignFreightListDto {
    product_ids;
    freight_list_id;
}
exports.AssignFreightListDto = AssignFreightListDto;
__decorate([
    (0, swagger_1.ApiProperty)({ type: [String] }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ArrayMaxSize)(500),
    (0, class_validator_1.IsUUID)(undefined, { each: true }),
    __metadata("design:type", Array)
], AssignFreightListDto.prototype, "product_ids", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ nullable: true, description: 'null = quitar el flete a esos productos.' }),
    (0, class_validator_1.ValidateIf)((dto) => dto.freight_list_id !== null),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", Object)
], AssignFreightListDto.prototype, "freight_list_id", void 0);
//# sourceMappingURL=freight-list.dto.js.map