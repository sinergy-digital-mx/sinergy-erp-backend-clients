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
exports.PayRemissionsDto = exports.InvoiceRemissionsDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const pos_sale_payment_method_enum_1 = require("../../../entities/pos/pos-sale-payment-method.enum");
const METHODS = [
    pos_sale_payment_method_enum_1.PosSalePaymentMethod.CASH,
    pos_sale_payment_method_enum_1.PosSalePaymentMethod.TRANSFER,
    pos_sale_payment_method_enum_1.PosSalePaymentMethod.CHECK,
    pos_sale_payment_method_enum_1.PosSalePaymentMethod.CARD,
];
class RemissionSelectionDto {
    customer_id;
    order_ids;
}
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], RemissionSelectionDto.prototype, "customer_id", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ArrayMaxSize)(100),
    (0, class_validator_1.ArrayUnique)(),
    (0, class_validator_1.IsUUID)('all', { each: true }),
    __metadata("design:type", Array)
], RemissionSelectionDto.prototype, "order_ids", void 0);
class InvoiceRemissionsDto extends RemissionSelectionDto {
    uso_cfdi;
    metodo_pago;
    forma_pago;
    regimen_fiscal;
}
exports.InvoiceRemissionsDto = InvoiceRemissionsDto;
__decorate([
    (0, class_validator_1.Matches)(/^[A-Z]{1,2}\d{2}$/),
    __metadata("design:type", String)
], InvoiceRemissionsDto.prototype, "uso_cfdi", void 0);
__decorate([
    (0, class_validator_1.IsIn)(['PUE', 'PPD']),
    __metadata("design:type", String)
], InvoiceRemissionsDto.prototype, "metodo_pago", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^\d{2}$/),
    __metadata("design:type", String)
], InvoiceRemissionsDto.prototype, "forma_pago", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^\d{3}$/),
    __metadata("design:type", String)
], InvoiceRemissionsDto.prototype, "regimen_fiscal", void 0);
class PayRemissionsDto extends RemissionSelectionDto {
    amount;
    payment_method;
    payment_date;
    reference_number;
    expected_pending;
}
exports.PayRemissionsDto = PayRemissionsDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0.01),
    __metadata("design:type", Number)
], PayRemissionsDto.prototype, "amount", void 0);
__decorate([
    (0, class_validator_1.IsIn)(METHODS),
    __metadata("design:type", Object)
], PayRemissionsDto.prototype, "payment_method", void 0);
__decorate([
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], PayRemissionsDto.prototype, "payment_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], PayRemissionsDto.prototype, "reference_number", void 0);
__decorate([
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], PayRemissionsDto.prototype, "expected_pending", void 0);
//# sourceMappingURL=remission.dto.js.map