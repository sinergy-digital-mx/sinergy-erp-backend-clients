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
exports.ADJUSTMENT_EVIDENCE_MAX_BYTES = exports.ADJUSTMENT_EVIDENCE_MIME_TYPES = exports.InventoryAdjustmentSummaryQueryDto = exports.InventoryAdjustmentBatchLookupDto = exports.InventoryAdjustmentProductLookupDto = exports.QueryInventoryAdjustmentDto = exports.RejectInventoryAdjustmentDto = exports.InventoryAdjustmentActionDto = exports.InventoryAdjustmentLineDto = exports.UpdateInventoryAdjustmentDto = exports.CreateInventoryAdjustmentDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const inventory_adjustment_enums_1 = require("../../../entities/inventory/inventory-adjustment.enums");
class CreateInventoryAdjustmentDto {
    warehouse_id;
    notes;
}
exports.CreateInventoryAdjustmentDto = CreateInventoryAdjustmentDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Almacén donde entra (y del que sale en reclasificación) la existencia' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateInventoryAdjustmentDto.prototype, "warehouse_id", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", String)
], CreateInventoryAdjustmentDto.prototype, "notes", void 0);
class UpdateInventoryAdjustmentDto {
    notes;
}
exports.UpdateInventoryAdjustmentDto = UpdateInventoryAdjustmentDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", Object)
], UpdateInventoryAdjustmentDto.prototype, "notes", void 0);
class InventoryAdjustmentLineDto {
    line_type;
    reason;
    notes;
    source_batch_id;
    source_quantity;
    product_id;
    uom_id;
    quantity;
    unit_cost_mxn;
}
exports.InventoryAdjustmentLineDto = InventoryAdjustmentLineDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: inventory_adjustment_enums_1.InventoryAdjustmentLineType }),
    (0, class_validator_1.IsEnum)(inventory_adjustment_enums_1.InventoryAdjustmentLineType),
    __metadata("design:type", String)
], InventoryAdjustmentLineDto.prototype, "line_type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: inventory_adjustment_enums_1.InventoryAdjustmentReason }),
    (0, class_validator_1.IsEnum)(inventory_adjustment_enums_1.InventoryAdjustmentReason),
    __metadata("design:type", String)
], InventoryAdjustmentLineDto.prototype, "reason", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Obligatoria si el motivo es "other"' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", Object)
], InventoryAdjustmentLineDto.prototype, "notes", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Reclasificación: lote del que sale la existencia' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", Object)
], InventoryAdjustmentLineDto.prototype, "source_batch_id", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Reclasificación: cantidad que sale del lote origen (en su unidad)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 3 }),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Object)
], InventoryAdjustmentLineDto.prototype, "source_quantity", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Producto que entra' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], InventoryAdjustmentLineDto.prototype, "product_id", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Unidad que entra (catálogo). Por omisión, la unidad base del producto' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", Object)
], InventoryAdjustmentLineDto.prototype, "uom_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Cantidad que entra' }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 3 }),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], InventoryAdjustmentLineDto.prototype, "quantity", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Entrada manual: costo unitario MXN (obligatorio)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 4 }),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Object)
], InventoryAdjustmentLineDto.prototype, "unit_cost_mxn", void 0);
class InventoryAdjustmentActionDto {
    notes;
}
exports.InventoryAdjustmentActionDto = InventoryAdjustmentActionDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Notas de autorización o motivo de cancelación' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], InventoryAdjustmentActionDto.prototype, "notes", void 0);
class RejectInventoryAdjustmentDto {
    reason;
}
exports.RejectInventoryAdjustmentDto = RejectInventoryAdjustmentDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Motivo del rechazo' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MinLength)(3),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], RejectInventoryAdjustmentDto.prototype, "reason", void 0);
class QueryInventoryAdjustmentDto {
    search;
    status;
    warehouse_id;
    billing_branch_id;
    fiscal_configuration_id;
    batch_id;
    created_from;
    created_to;
    page;
    limit;
}
exports.QueryInventoryAdjustmentDto = QueryInventoryAdjustmentDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Folio, producto o SKU' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], QueryInventoryAdjustmentDto.prototype, "search", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: inventory_adjustment_enums_1.InventoryAdjustmentStatus }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(inventory_adjustment_enums_1.InventoryAdjustmentStatus),
    __metadata("design:type", String)
], QueryInventoryAdjustmentDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryInventoryAdjustmentDto.prototype, "warehouse_id", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryInventoryAdjustmentDto.prototype, "billing_branch_id", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Razón social' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryInventoryAdjustmentDto.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Ajustes que tocan este lote (origen o creado)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryInventoryAdjustmentDto.prototype, "batch_id", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], QueryInventoryAdjustmentDto.prototype, "created_from", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], QueryInventoryAdjustmentDto.prototype, "created_to", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 1 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], QueryInventoryAdjustmentDto.prototype, "page", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 20 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], QueryInventoryAdjustmentDto.prototype, "limit", void 0);
class InventoryAdjustmentProductLookupDto {
    search;
}
exports.InventoryAdjustmentProductLookupDto = InventoryAdjustmentProductLookupDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Nombre o SKU' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], InventoryAdjustmentProductLookupDto.prototype, "search", void 0);
class InventoryAdjustmentBatchLookupDto {
    warehouse_id;
    search;
}
exports.InventoryAdjustmentBatchLookupDto = InventoryAdjustmentBatchLookupDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], InventoryAdjustmentBatchLookupDto.prototype, "warehouse_id", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Lote, producto o SKU' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], InventoryAdjustmentBatchLookupDto.prototype, "search", void 0);
class InventoryAdjustmentSummaryQueryDto {
    months;
    fiscal_configuration_id;
}
exports.InventoryAdjustmentSummaryQueryDto = InventoryAdjustmentSummaryQueryDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Meses hacia atrás (incluye el actual)', default: 6 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(24),
    __metadata("design:type", Number)
], InventoryAdjustmentSummaryQueryDto.prototype, "months", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Razón social' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], InventoryAdjustmentSummaryQueryDto.prototype, "fiscal_configuration_id", void 0);
exports.ADJUSTMENT_EVIDENCE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
exports.ADJUSTMENT_EVIDENCE_MAX_BYTES = 10 * 1024 * 1024;
//# sourceMappingURL=inventory-adjustment.dto.js.map