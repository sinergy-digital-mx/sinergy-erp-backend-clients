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
exports.SubmitPublicLeadDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const trim = ({ value }) => (typeof value === 'string' ? value.trim() : value);
class SubmitPublicLeadDto {
    form_key;
    name;
    email;
    phone;
    company;
    interest;
    message;
    website;
    started_at;
    captcha_token;
    page;
}
exports.SubmitPublicLeadDto = SubmitPublicLeadDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Clave pública del formulario', example: 'vexia-site' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(60),
    __metadata("design:type", String)
], SubmitPublicLeadDto.prototype, "form_key", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Nombre completo', example: 'Ana Torres' }),
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 120),
    __metadata("design:type", String)
], SubmitPublicLeadDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Correo', example: 'ana@empresa.mx' }),
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsEmail)(),
    (0, class_validator_1.MaxLength)(160),
    __metadata("design:type", String)
], SubmitPublicLeadDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Teléfono (opcional)', required: false, example: '+52 664 123 4567' }),
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(30),
    __metadata("design:type", String)
], SubmitPublicLeadDto.prototype, "phone", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Empresa (opcional)', required: false, example: 'Maderería del Valle' }),
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(160),
    __metadata("design:type", String)
], SubmitPublicLeadDto.prototype, "company", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Qué necesita (opcional)', required: false, example: 'pollux' }),
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(60),
    __metadata("design:type", String)
], SubmitPublicLeadDto.prototype, "interest", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Mensaje', example: 'Queremos un punto de venta para 3 sucursales.' }),
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(5, 3000),
    __metadata("design:type", String)
], SubmitPublicLeadDto.prototype, "message", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Campo trampa: debe ir vacío', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", String)
], SubmitPublicLeadDto.prototype, "website", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Milisegundos (epoch) en que se abrió el formulario', example: 1765000000000 }),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], SubmitPublicLeadDto.prototype, "started_at", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Token de Cloudflare Turnstile (si el formulario lo usa)', required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(4096),
    __metadata("design:type", String)
], SubmitPublicLeadDto.prototype, "captcha_token", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Página desde la que se envió', required: false, example: '/contacto/' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", String)
], SubmitPublicLeadDto.prototype, "page", void 0);
//# sourceMappingURL=submit-public-lead.dto.js.map