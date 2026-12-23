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
exports.RegisterCreditPaymentDto = exports.CreditPaymentAllocationDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const pos_sale_payment_method_enum_1 = require("../../../entities/pos/pos-sale-payment-method.enum");
const CREDIT_PAYMENT_METHODS = [
    pos_sale_payment_method_enum_1.PosSalePaymentMethod.CASH,
    pos_sale_payment_method_enum_1.PosSalePaymentMethod.CARD,
    pos_sale_payment_method_enum_1.PosSalePaymentMethod.TRANSFER,
    pos_sale_payment_method_enum_1.PosSalePaymentMethod.CHECK,
];
class CreditPaymentAllocationDto {
    sales_order_id;
    amount;
}
exports.CreditPaymentAllocationDto = CreditPaymentAllocationDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreditPaymentAllocationDto.prototype, "sales_order_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 500, description: 'En la moneda en que se recibe el pago' }),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0.01),
    __metadata("design:type", Number)
], CreditPaymentAllocationDto.prototype, "amount", void 0);
class RegisterCreditPaymentDto {
    request_id;
    customer_id;
    payment_method;
    currency;
    reference_number;
    allocations;
    exchange_rate;
    billing_branch_id;
    collected_by_user_id;
}
exports.RegisterCreditPaymentDto = RegisterCreditPaymentDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Id único del intento: repetirlo regresa el mismo cobro' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], RegisterCreditPaymentDto.prototype, "request_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], RegisterCreditPaymentDto.prototype, "customer_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: CREDIT_PAYMENT_METHODS }),
    (0, class_validator_1.IsIn)(CREDIT_PAYMENT_METHODS),
    __metadata("design:type", Object)
], RegisterCreditPaymentDto.prototype, "payment_method", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ['MXN', 'USD'] }),
    (0, class_validator_1.IsIn)(['MXN', 'USD']),
    __metadata("design:type", String)
], RegisterCreditPaymentDto.prototype, "currency", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Obligatoria en transferencia y cheque' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], RegisterCreditPaymentDto.prototype, "reference_number", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [CreditPaymentAllocationDto] }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ArrayMaxSize)(100),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => CreditPaymentAllocationDto),
    __metadata("design:type", Array)
], RegisterCreditPaymentDto.prototype, "allocations", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Tipo de cambio del día con el que se calculó el pago; si ya cambió, se rechaza' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], RegisterCreditPaymentDto.prototype, "exchange_rate", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RegisterCreditPaymentDto.prototype, "billing_branch_id", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Persona que cobra, ya validada con su código' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], RegisterCreditPaymentDto.prototype, "collected_by_user_id", void 0);
//# sourceMappingURL=register-credit-payment.dto.js.map