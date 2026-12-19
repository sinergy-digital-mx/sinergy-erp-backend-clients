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
exports.UpdateFiscalConfigurationDto = void 0;
const class_validator_1 = require("class-validator");
const public_invoice_policy_util_1 = require("../../accounting/utils/public-invoice-policy.util");
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
function normalizeOptionalBrandColor(value) {
    if (value === undefined) {
        return undefined;
    }
    if (value === null || value === '') {
        return null;
    }
    return String(value).trim().toLowerCase();
}
class UpdateFiscalConfigurationDto {
    razon_social;
    rfc;
    persona_type;
    prefix;
    fiscal_regime;
    fiscal_postal_code;
    digital_seal;
    digital_seal_password;
    private_key;
    logo;
    use_as_system_logo;
    logo_mask_color;
    brand_color_start;
    brand_color_mid;
    brand_color_end;
    pos_sales_bar_color;
    pos_cash_bar_color;
    status;
    quotation_expiration_days;
    advance_invoicing_enabled;
    advances_pos_only;
    iva_enabled;
    ieps_enabled;
    multi_fiscal_transfers_enabled;
    is_default;
    global_invoice_auto_enabled;
    global_invoice_block_after_month;
    global_invoice_hour;
    global_invoice_timezone;
}
exports.UpdateFiscalConfigurationDto = UpdateFiscalConfigurationDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateFiscalConfigurationDto.prototype, "razon_social", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/, {
        message: 'El RFC no tiene un formato válido (3-4 letras + 6 dígitos + 3 alfanuméricos)',
    }),
    __metadata("design:type", String)
], UpdateFiscalConfigurationDto.prototype, "rfc", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateFiscalConfigurationDto.prototype, "persona_type", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Prefijo para lotes de recepción (ej. MZN). Letras/números, máx. 10, sin guiones',
        example: 'MZN',
        maxLength: 10,
        nullable: true,
    }),
    (0, class_transformer_1.Transform)(({ value }) => {
        if (value === undefined) {
            return undefined;
        }
        if (value === null || value === '') {
            return null;
        }
        return String(value);
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, value) => value !== null && value !== undefined),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(10),
    __metadata("design:type", Object)
], UpdateFiscalConfigurationDto.prototype, "prefix", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateFiscalConfigurationDto.prototype, "fiscal_regime", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, value) => value !== null && value !== ''),
    (0, class_validator_1.Matches)(/^\d{5}$/, { message: 'El código postal fiscal debe tener 5 dígitos' }),
    __metadata("design:type", Object)
], UpdateFiscalConfigurationDto.prototype, "fiscal_postal_code", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateFiscalConfigurationDto.prototype, "digital_seal", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateFiscalConfigurationDto.prototype, "digital_seal_password", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateFiscalConfigurationDto.prototype, "private_key", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateFiscalConfigurationDto.prototype, "logo", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Usa el logo de esta razón social como marca del menú. Solo una puede estar activa.',
    }),
    (0, class_transformer_1.Transform)(({ value }) => {
        if (value === undefined)
            return undefined;
        return value === true || value === 'true' || value === 1 || value === '1';
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateFiscalConfigurationDto.prototype, "use_as_system_logo", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Máscara de un solo color para el logo del menú. Vacío quita la máscara. El archivo no cambia.',
        example: '#ffffff',
        nullable: true,
    }),
    (0, class_transformer_1.Transform)(({ value }) => normalizeOptionalBrandColor(value)),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, value) => value !== null && value !== undefined),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^#[0-9A-Fa-f]{6}$/, {
        message: 'La máscara del logo debe ser hexadecimal de 6 dígitos, por ejemplo #ffffff.',
    }),
    __metadata("design:type", Object)
], UpdateFiscalConfigurationDto.prototype, "logo_mask_color", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Color de arriba del menú. Vacío restaura el índigo de Pólux. También pinta el fondo en celular.',
        example: '#1e1b4b',
        nullable: true,
    }),
    (0, class_transformer_1.Transform)(({ value }) => normalizeOptionalBrandColor(value)),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, value) => value !== null && value !== undefined),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^#[0-9A-Fa-f]{6}$/, {
        message: 'El color de arriba debe ser hexadecimal de 6 dígitos, por ejemplo #1e1b4b.',
    }),
    __metadata("design:type", Object)
], UpdateFiscalConfigurationDto.prototype, "brand_color_start", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Color de en medio del degradado del menú. Vacío restaura el de Pólux.',
        example: '#312e81',
        nullable: true,
    }),
    (0, class_transformer_1.Transform)(({ value }) => normalizeOptionalBrandColor(value)),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, value) => value !== null && value !== undefined),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^#[0-9A-Fa-f]{6}$/, {
        message: 'El color de en medio debe ser hexadecimal de 6 dígitos, por ejemplo #312e81.',
    }),
    __metadata("design:type", Object)
], UpdateFiscalConfigurationDto.prototype, "brand_color_mid", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Color de abajo del degradado del menú. Vacío restaura el de Pólux.',
        example: '#4c1d95',
        nullable: true,
    }),
    (0, class_transformer_1.Transform)(({ value }) => normalizeOptionalBrandColor(value)),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, value) => value !== null && value !== undefined),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^#[0-9A-Fa-f]{6}$/, {
        message: 'El color de abajo debe ser hexadecimal de 6 dígitos, por ejemplo #4c1d95.',
    }),
    __metadata("design:type", Object)
], UpdateFiscalConfigurationDto.prototype, "brand_color_end", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Color de la barra de POS Ventas. Vacío deja la barra oscura de siempre.',
        example: '#1b4332',
        nullable: true,
    }),
    (0, class_transformer_1.Transform)(({ value }) => normalizeOptionalBrandColor(value)),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, value) => value !== null && value !== undefined),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^#[0-9A-Fa-f]{6}$/, {
        message: 'El color de POS Ventas debe ser hexadecimal de 6 dígitos, por ejemplo #1b4332.',
    }),
    __metadata("design:type", Object)
], UpdateFiscalConfigurationDto.prototype, "pos_sales_bar_color", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Color de la barra de POS Caja. Vacío deja la barra oscura de siempre.',
        example: '#245c3c',
        nullable: true,
    }),
    (0, class_transformer_1.Transform)(({ value }) => normalizeOptionalBrandColor(value)),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, value) => value !== null && value !== undefined),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^#[0-9A-Fa-f]{6}$/, {
        message: 'El color de POS Caja debe ser hexadecimal de 6 dígitos, por ejemplo #245c3c.',
    }),
    __metadata("design:type", Object)
], UpdateFiscalConfigurationDto.prototype, "pos_cash_bar_color", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateFiscalConfigurationDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Días de vigencia de cotizaciones. Vacío = no se cancelan solas. El proceso diario cancela las Creada al cumplir esos días.',
        example: 15,
        minimum: 1,
        maximum: 3650,
        nullable: true,
    }),
    (0, class_transformer_1.Transform)(({ value }) => {
        if (value === undefined) {
            return undefined;
        }
        if (value === null || value === '') {
            return null;
        }
        const days = Number(value);
        if (!Number.isFinite(days) || days <= 0) {
            return null;
        }
        return Math.trunc(days);
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, value) => value !== null && value !== undefined),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(3650),
    __metadata("design:type", Object)
], UpdateFiscalConfigurationDto.prototype, "quotation_expiration_days", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Permite factura de anticipo en cotizaciones y órdenes de esta razón social.',
    }),
    (0, class_transformer_1.Transform)(({ value }) => {
        if (value === undefined)
            return undefined;
        return value === true || value === 'true' || value === 1 || value === '1';
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateFiscalConfigurationDto.prototype, "advance_invoicing_enabled", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Anticipos solo desde Punto de venta (no desde el detalle de cotizaciones ni órdenes).',
    }),
    (0, class_transformer_1.Transform)(({ value }) => {
        if (value === undefined)
            return undefined;
        return value === true || value === 'true' || value === 1 || value === '1';
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateFiscalConfigurationDto.prototype, "advances_pos_only", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'IVA en compras, ventas y cotizaciones de esta razón social.' }),
    (0, class_transformer_1.Transform)(({ value }) => {
        if (value === undefined)
            return undefined;
        return value === true || value === 'true' || value === 1 || value === '1';
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateFiscalConfigurationDto.prototype, "iva_enabled", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'IEPS en producto, compras, ventas, cotizaciones, PDF y factura de esta razón social.' }),
    (0, class_transformer_1.Transform)(({ value }) => {
        if (value === undefined)
            return undefined;
        return value === true || value === 'true' || value === 1 || value === '1';
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateFiscalConfigurationDto.prototype, "ieps_enabled", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Permite transferir inventario de esta razón social hacia otra.',
    }),
    (0, class_transformer_1.Transform)(({ value }) => {
        if (value === undefined)
            return undefined;
        return value === true || value === 'true' || value === 1 || value === '1';
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateFiscalConfigurationDto.prototype, "multi_fiscal_transfers_enabled", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Razón social predeterminada de la organización (solo una). Inventario la preselecciona.',
    }),
    (0, class_transformer_1.Transform)(({ value }) => {
        if (value === undefined)
            return undefined;
        return value === true || value === 'true' || value === 1 || value === '1';
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateFiscalConfigurationDto.prototype, "is_default", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'El último día del mes, a la hora indicada, timbra la factura a público en general con las órdenes que el cliente no facturó.',
    }),
    (0, class_transformer_1.Transform)(({ value }) => {
        if (value === undefined)
            return undefined;
        return value === true || value === 'true' || value === 1 || value === '1';
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateFiscalConfigurationDto.prototype, "global_invoice_auto_enabled", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'No permite facturar la orden por separado después de la hora de cierre del mes de la orden.',
    }),
    (0, class_transformer_1.Transform)(({ value }) => {
        if (value === undefined)
            return undefined;
        return value === true || value === 'true' || value === 1 || value === '1';
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateFiscalConfigurationDto.prototype, "global_invoice_block_after_month", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Hora en punto del cierre (0–23), en la zona horaria de la razón social.',
        minimum: 0,
        maximum: 23,
        nullable: true,
    }),
    (0, class_transformer_1.Transform)(({ value }) => {
        if (value === undefined)
            return undefined;
        if (value === null || value === '')
            return null;
        const hour = Number(value);
        return Number.isFinite(hour) ? Math.trunc(hour) : value;
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, value) => value !== null && value !== undefined),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(23),
    __metadata("design:type", Object)
], UpdateFiscalConfigurationDto.prototype, "global_invoice_hour", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Zona horaria IANA de México para el mes de la orden y la hora de cierre.',
        example: 'America/Tijuana',
        nullable: true,
    }),
    (0, class_transformer_1.Transform)(({ value }) => {
        if (value === undefined)
            return undefined;
        if (value === null || value === '')
            return null;
        return String(value);
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, value) => value !== null && value !== undefined),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsIn)(public_invoice_policy_util_1.MEXICO_TIME_ZONE_IDS),
    __metadata("design:type", Object)
], UpdateFiscalConfigurationDto.prototype, "global_invoice_timezone", void 0);
//# sourceMappingURL=update-fiscal-configuration.dto.js.map