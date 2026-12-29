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
exports.CloseDriverReturnDto = exports.CheckShippingDocumentDto = exports.QueryDriverReturnsDto = exports.UpdateDocumentSeriesDto = exports.CreateOrderDocumentDto = exports.QueryDeliveryBillingDto = exports.BILLING_PAYMENTS = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const shipping_document_entity_1 = require("../../../entities/logistics/shipping-document.entity");
const order_document_entity_1 = require("../../../entities/sales-orders/order-document.entity");
exports.BILLING_PAYMENTS = ['cash', 'transfer', 'pending', 'credit'];
class QueryDeliveryBillingDto {
    from;
    to;
    billing_branch_id;
}
exports.QueryDeliveryBillingDto = QueryDeliveryBillingDto;
__decorate([
    (0, class_validator_1.IsISO8601)({ strict: true }),
    __metadata("design:type", String)
], QueryDeliveryBillingDto.prototype, "from", void 0);
__decorate([
    (0, class_validator_1.IsISO8601)({ strict: true }),
    __metadata("design:type", String)
], QueryDeliveryBillingDto.prototype, "to", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryDeliveryBillingDto.prototype, "billing_branch_id", void 0);
class CreateOrderDocumentDto {
    document;
    payment;
    uso_cfdi;
    as_public;
    regimen_fiscal;
}
exports.CreateOrderDocumentDto = CreateOrderDocumentDto;
__decorate([
    (0, class_validator_1.IsIn)(['invoice', 'remission', 'notice']),
    __metadata("design:type", String)
], CreateOrderDocumentDto.prototype, "document", void 0);
__decorate([
    (0, class_validator_1.IsIn)([...exports.BILLING_PAYMENTS]),
    __metadata("design:type", String)
], CreateOrderDocumentDto.prototype, "payment", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^[A-Z]{1,2}\d{2}$/),
    __metadata("design:type", String)
], CreateOrderDocumentDto.prototype, "uso_cfdi", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateOrderDocumentDto.prototype, "as_public", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^\d{3}$/),
    __metadata("design:type", String)
], CreateOrderDocumentDto.prototype, "regimen_fiscal", void 0);
class UpdateDocumentSeriesDto {
    kind;
    next_number;
    fiscal_configuration_id;
}
exports.UpdateDocumentSeriesDto = UpdateDocumentSeriesDto;
__decorate([
    (0, class_validator_1.IsIn)([...order_document_entity_1.ORDER_DOCUMENT_KINDS]),
    __metadata("design:type", String)
], UpdateDocumentSeriesDto.prototype, "kind", void 0);
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(99_999_999),
    __metadata("design:type", Number)
], UpdateDocumentSeriesDto.prototype, "next_number", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], UpdateDocumentSeriesDto.prototype, "fiscal_configuration_id", void 0);
class QueryDriverReturnsDto {
    status;
    billing_branch_id;
    date_from;
    date_to;
}
exports.QueryDriverReturnsDto = QueryDriverReturnsDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['pending', 'closed', 'all']),
    __metadata("design:type", String)
], QueryDriverReturnsDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryDriverReturnsDto.prototype, "billing_branch_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsISO8601)({ strict: true }),
    __metadata("design:type", String)
], QueryDriverReturnsDto.prototype, "date_from", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsISO8601)({ strict: true }),
    __metadata("design:type", String)
], QueryDriverReturnsDto.prototype, "date_to", void 0);
class CheckShippingDocumentDto {
    status;
    amount_received;
    notes;
}
exports.CheckShippingDocumentDto = CheckShippingDocumentDto;
__decorate([
    (0, class_validator_1.IsIn)([...shipping_document_entity_1.SHIPPING_DOCUMENT_STATUSES]),
    __metadata("design:type", String)
], CheckShippingDocumentDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CheckShippingDocumentDto.prototype, "amount_received", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", String)
], CheckShippingDocumentDto.prototype, "notes", void 0);
class CloseDriverReturnDto {
    notes;
}
exports.CloseDriverReturnDto = CloseDriverReturnDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", String)
], CloseDriverReturnDto.prototype, "notes", void 0);
//# sourceMappingURL=delivery-billing.dto.js.map