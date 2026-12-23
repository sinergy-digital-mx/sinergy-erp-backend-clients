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
exports.SendOrderConfirmationDto = exports.ConfirmationEmailDto = exports.ConfirmationWhatsappDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class ConfirmationWhatsappDto {
    phone;
    group_id;
    group_name;
}
exports.ConfirmationWhatsappDto = ConfirmationWhatsappDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(32),
    __metadata("design:type", String)
], ConfirmationWhatsappDto.prototype, "phone", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], ConfirmationWhatsappDto.prototype, "group_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(160),
    __metadata("design:type", String)
], ConfirmationWhatsappDto.prototype, "group_name", void 0);
class ConfirmationEmailDto {
    to;
}
exports.ConfirmationEmailDto = ConfirmationEmailDto;
__decorate([
    (0, class_validator_1.IsEmail)({}, { message: 'El correo no es válido' }),
    (0, class_validator_1.MaxLength)(255),
    __metadata("design:type", String)
], ConfirmationEmailDto.prototype, "to", void 0);
class SendOrderConfirmationDto {
    whatsapp;
    email;
    document;
    remember;
}
exports.SendOrderConfirmationDto = SendOrderConfirmationDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => ConfirmationWhatsappDto),
    __metadata("design:type", ConfirmationWhatsappDto)
], SendOrderConfirmationDto.prototype, "whatsapp", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => ConfirmationEmailDto),
    __metadata("design:type", ConfirmationEmailDto)
], SendOrderConfirmationDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['invoice', 'remission', 'order']),
    __metadata("design:type", String)
], SendOrderConfirmationDto.prototype, "document", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], SendOrderConfirmationDto.prototype, "remember", void 0);
//# sourceMappingURL=send-order-confirmation.dto.js.map