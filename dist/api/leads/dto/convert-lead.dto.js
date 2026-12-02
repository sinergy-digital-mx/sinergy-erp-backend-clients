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
exports.ConvertLeadDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
class ConvertLeadDto {
    mode;
    customer_id;
}
exports.ConvertLeadDto = ConvertLeadDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ['new', 'existing'], description: 'new crea el cliente; existing lo liga a uno ya registrado' }),
    (0, class_validator_1.IsIn)(['new', 'existing']),
    __metadata("design:type", String)
], ConvertLeadDto.prototype, "mode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false, description: 'Cliente existente. Obligatorio cuando mode es existing' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], ConvertLeadDto.prototype, "customer_id", void 0);
//# sourceMappingURL=convert-lead.dto.js.map