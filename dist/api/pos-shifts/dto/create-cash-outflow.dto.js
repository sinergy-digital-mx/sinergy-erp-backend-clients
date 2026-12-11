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
exports.CreateCashOutflowDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class CreateCashOutflowDto {
    currency;
    amount;
    reason;
    comment;
}
exports.CreateCashOutflowDto = CreateCashOutflowDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ['MXN', 'USD'] }),
    (0, class_validator_1.IsEnum)(['MXN', 'USD']),
    __metadata("design:type", String)
], CreateCashOutflowDto.prototype, "currency", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 250 }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0.01),
    __metadata("design:type", Number)
], CreateCashOutflowDto.prototype, "amount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ['expense', 'voucher'], description: 'expense = Gasto, voucher = Vale' }),
    (0, class_validator_1.IsEnum)(['expense', 'voucher']),
    __metadata("design:type", String)
], CreateCashOutflowDto.prototype, "reason", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Garrafones de agua' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(3, { message: 'Escribe un comentario (para qué fue el dinero).' }),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], CreateCashOutflowDto.prototype, "comment", void 0);
//# sourceMappingURL=create-cash-outflow.dto.js.map