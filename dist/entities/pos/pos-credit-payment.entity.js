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
exports.PosCreditPayment = void 0;
const typeorm_1 = require("typeorm");
const pos_sale_payment_method_enum_1 = require("./pos-sale-payment-method.enum");
let PosCreditPayment = class PosCreditPayment {
    id;
    tenant_id;
    number;
    series;
    request_id;
    customer_id;
    fiscal_configuration_id;
    billing_branch_id;
    pos_daily_shift_id;
    payment_method;
    currency;
    amount;
    exchange_rate;
    amount_mxn;
    reference_number;
    complement_status;
    complement_error;
    created_by;
    created_at;
    updated_at;
};
exports.PosCreditPayment = PosCreditPayment;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], PosCreditPayment.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PosCreditPayment.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], PosCreditPayment.prototype, "number", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 8, default: '' }),
    __metadata("design:type", String)
], PosCreditPayment.prototype, "series", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PosCreditPayment.prototype, "request_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], PosCreditPayment.prototype, "customer_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PosCreditPayment.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PosCreditPayment.prototype, "billing_branch_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PosCreditPayment.prototype, "pos_daily_shift_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20 }),
    __metadata("design:type", String)
], PosCreditPayment.prototype, "payment_method", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 3, default: 'MXN' }),
    __metadata("design:type", String)
], PosCreditPayment.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 2 }),
    __metadata("design:type", Number)
], PosCreditPayment.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 6, nullable: true }),
    __metadata("design:type", Object)
], PosCreditPayment.prototype, "exchange_rate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 2 }),
    __metadata("design:type", Number)
], PosCreditPayment.prototype, "amount_mxn", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", Object)
], PosCreditPayment.prototype, "reference_number", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20, default: 'none' }),
    __metadata("design:type", String)
], PosCreditPayment.prototype, "complement_status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, nullable: true }),
    __metadata("design:type", Object)
], PosCreditPayment.prototype, "complement_error", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PosCreditPayment.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], PosCreditPayment.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], PosCreditPayment.prototype, "updated_at", void 0);
exports.PosCreditPayment = PosCreditPayment = __decorate([
    (0, typeorm_1.Entity)('pos_credit_payments'),
    (0, typeorm_1.Index)('UQ_pos_credit_payment_number', ['tenant_id', 'series', 'number'], { unique: true }),
    (0, typeorm_1.Index)('UQ_pos_credit_payment_request', ['tenant_id', 'request_id'], { unique: true })
], PosCreditPayment);
//# sourceMappingURL=pos-credit-payment.entity.js.map