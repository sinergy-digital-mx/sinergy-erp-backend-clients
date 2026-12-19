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
exports.CollectPosSaleDto = exports.CollectCardPaymentDto = exports.CollectTransferPaymentDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const pos_sale_payment_method_enum_1 = require("../../../entities/pos/pos-sale-payment-method.enum");
class CollectTransferPaymentDto {
    amount_mxn;
    reference;
}
exports.CollectTransferPaymentDto = CollectTransferPaymentDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Monto de esta transferencia (MXN)' }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.01),
    __metadata("design:type", Number)
], CollectTransferPaymentDto.prototype, "amount_mxn", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Referencia o folio de rastreo de esta transferencia' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CollectTransferPaymentDto.prototype, "reference", void 0);
class CollectCardPaymentDto {
    amount_mxn;
    reference;
    card_kind;
}
exports.CollectCardPaymentDto = CollectCardPaymentDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Monto de este cargo de tarjeta (MXN)' }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.01),
    __metadata("design:type", Number)
], CollectCardPaymentDto.prototype, "amount_mxn", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false, description: 'Número de voucher del ticket de la terminal' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CollectCardPaymentDto.prototype, "reference", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false, enum: ['debit', 'credit'], description: 'Débito o crédito' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['debit', 'credit']),
    __metadata("design:type", String)
], CollectCardPaymentDto.prototype, "card_kind", void 0);
class CollectPosSaleDto {
    billing_branch_id;
    collected_by_user_id;
    customer_id;
    payment_method;
    amount_cash_mxn;
    amount_cash_usd;
    usd_exchange_rate;
    amount_transfer_mxn;
    transfer_reference;
    transfer_payments;
    transfer_payer_name;
    transfer_payer_business_name;
    amount_card_mxn;
    card_reference;
    card_kind;
    card_payer_name;
    card_payer_phone;
    card_payments;
    amount_check_mxn;
    amount_check_usd;
    check_reference;
    check_payer_name;
    check_payer_phone;
    amount_credit_mxn;
    generate_invoice;
    invoice_as_public;
    stamp_environment;
    order_currency;
    received_cash_mxn;
    received_cash_usd;
    notes;
    walk_in_name;
    walk_in_phone;
    walk_in_rfc;
}
exports.CollectPosSaleDto = CollectPosSaleDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Sucursal seleccionada en POS. El cobro entra al corte abierto de esa sucursal.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "billing_branch_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Persona que cobra, ya validada con su código. Si no se envía, queda la terminal de caja.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "collected_by_user_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Cliente al cobrar. Si no se envía, se mantiene el de la orden (p. ej. mostrador).',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(({ value }) => value === '' || value === null || value === undefined ? undefined : Number(value)),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], CollectPosSaleDto.prototype, "customer_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        enum: pos_sale_payment_method_enum_1.PosSalePaymentMethod,
        description: 'Método de pago aplicado en cobranza',
    }),
    (0, class_validator_1.IsEnum)(pos_sale_payment_method_enum_1.PosSalePaymentMethod),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "payment_method", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Monto de la orden cubierto con efectivo MXN',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CollectPosSaleDto.prototype, "amount_cash_mxn", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Monto en USD aplicado a la orden (se convierte con tipo de cambio)',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CollectPosSaleDto.prototype, "amount_cash_usd", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Tipo de cambio USD→MXN. Obligatorio si hay efectivo o cheque en dólares',
    }),
    (0, class_validator_1.ValidateIf)((dto) => (dto.amount_cash_usd ?? 0) > 0 || (dto.amount_check_usd ?? 0) > 0),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.0001),
    __metadata("design:type", Number)
], CollectPosSaleDto.prototype, "usd_exchange_rate", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false, description: 'Monto cubierto con transferencia (MXN)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CollectPosSaleDto.prototype, "amount_transfer_mxn", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false, description: 'Referencia de la primera transferencia' }),
    (0, class_validator_1.ValidateIf)((dto) => (dto.amount_transfer_mxn ?? 0) > 0 && !(dto.transfer_payments?.length)),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "transfer_reference", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        type: [CollectTransferPaymentDto],
        description: 'Transferencias del cobro (2 o más en mixto). Cada una lleva monto y referencia. La suma debe coincidir con amount_transfer_mxn si se envía.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(8),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => CollectTransferPaymentDto),
    __metadata("design:type", Array)
], CollectPosSaleDto.prototype, "transfer_payments", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Nombre de quien transfiere. Obligatorio si no hay razón social y hay monto de transferencia.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "transfer_payer_name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Razón social de quien transfiere. Obligatoria si no hay nombre y hay monto de transferencia.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(180),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "transfer_payer_business_name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false, description: 'Monto cubierto con tarjeta (MXN)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CollectPosSaleDto.prototype, "amount_card_mxn", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false, description: 'Número de voucher del ticket de la terminal' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "card_reference", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        enum: ['debit', 'credit'],
        description: 'Débito o crédito. Obligatorio si hay un solo cargo de tarjeta.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['debit', 'credit']),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "card_kind", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Nombre de quien paga con tarjeta. Obligatorio si amount_card_mxn > 0.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "card_payer_name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Teléfono de quien paga con tarjeta (mínimo 10 dígitos). Obligatorio si amount_card_mxn > 0.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(20),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "card_payer_phone", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        type: [CollectCardPaymentDto],
        description: 'Cargos de tarjeta en mixto (2 o más tarjetas). La suma debe coincidir con amount_card_mxn si se envía.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(8),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => CollectCardPaymentDto),
    __metadata("design:type", Array)
], CollectPosSaleDto.prototype, "card_payments", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false, description: 'Monto cubierto con cheque (MXN)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CollectPosSaleDto.prototype, "amount_check_mxn", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Monto del cheque en USD. Se convierte con usd_exchange_rate.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CollectPosSaleDto.prototype, "amount_check_usd", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false, description: 'Número o referencia del cheque' }),
    (0, class_validator_1.ValidateIf)((dto) => (dto.amount_check_mxn ?? 0) > 0 || (dto.amount_check_usd ?? 0) > 0),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "check_reference", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Nombre de quien paga con cheque. Obligatorio si el cheque tiene monto.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "check_payer_name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Teléfono de quien paga con cheque (mínimo 10 dígitos). Obligatorio si el cheque tiene monto.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(20),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "check_payer_phone", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Monto cubierto a crédito (MXN). Si payment_method = credit y se omite, se usa el saldo pendiente.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CollectPosSaleDto.prototype, "amount_credit_mxn", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Si true, pide timbrar factura al cobrar. Requiere datos fiscales completos del cliente.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CollectPosSaleDto.prototype, "generate_invoice", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Facturar como público en general: RFC XAXX010101000, régimen 616, uso S01, a nombre del cliente. Solo caja.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CollectPosSaleDto.prototype, "invoice_as_public", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        enum: ['demo', 'production'],
        description: 'Obsoleto: se ignora. El ambiente lo define la razón social (Configuración › Facturación).',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['demo', 'production']),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "stamp_environment", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        enum: ['MXN', 'USD'],
        default: 'MXN',
        description: 'Moneda de la orden y de la factura. USD solo si el pago aplicado en dólares es mayor que el pago en pesos.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(['MXN', 'USD']),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "order_currency", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Efectivo MXN recibido del cliente (para calcular cambio)',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CollectPosSaleDto.prototype, "received_cash_mxn", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Efectivo USD recibido del cliente (para calcular cambio)',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CollectPosSaleDto.prototype, "received_cash_usd", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "notes", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Nombre para el ticket si se cobra como Público en general. Vacío lo borra.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "walk_in_name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Teléfono para el ticket si se cobra como Público en general.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(20),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "walk_in_phone", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'RFC para el ticket si se cobra como Público en general. Vacío lo borra.',
    }),
    (0, class_transformer_1.Transform)(({ value }) => typeof value === 'string' ? value.trim().toUpperCase().replace(/[\s-]/g, '') : value),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, value) => typeof value === 'string' && value.length > 0),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/, {
        message: 'El RFC debe tener 12 o 13 caracteres',
    }),
    __metadata("design:type", String)
], CollectPosSaleDto.prototype, "walk_in_rfc", void 0);
//# sourceMappingURL=collect-pos-sale.dto.js.map