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
exports.WasteReportQueryDto = exports.WasteListQueryDto = exports.UpdateWasteResolutionDto = exports.CreateWasteDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const waste_enums_1 = require("../../../entities/waste/waste.enums");
const trimOrNull = ({ value }) => typeof value === 'string' ? value.trim() || null : value;
const emptyToUndefined = ({ value }) => value === '' || value === null ? undefined : value;
class CreateWasteDto {
    inventory_batch_id;
    quantity;
    reason;
    source;
    notes;
    evidence_url;
    claim_vendor;
}
exports.CreateWasteDto = CreateWasteDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Lote del que sale la merma' }),
    (0, class_validator_1.IsUUID)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateWasteDto.prototype, "inventory_batch_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Cantidad en la UOM del lote', example: 2.5 }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.001),
    (0, class_validator_1.Max)(999999.999),
    __metadata("design:type", Number)
], CreateWasteDto.prototype, "quantity", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: waste_enums_1.WasteReason }),
    (0, class_validator_1.IsEnum)(waste_enums_1.WasteReason),
    __metadata("design:type", String)
], CreateWasteDto.prototype, "reason", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: [waste_enums_1.WasteSource.INVENTORY, waste_enums_1.WasteSource.RETURN], required: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)([waste_enums_1.WasteSource.INVENTORY, waste_enums_1.WasteSource.RETURN]),
    __metadata("design:type", String)
], CreateWasteDto.prototype, "source", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(trimOrNull),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", Object)
], CreateWasteDto.prototype, "notes", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(trimOrNull),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", Object)
], CreateWasteDto.prototype, "evidence_url", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateWasteDto.prototype, "claim_vendor", void 0);
class UpdateWasteResolutionDto {
    resolution_status;
    resolution_date;
    resolution_notes;
}
exports.UpdateWasteResolutionDto = UpdateWasteResolutionDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: waste_enums_1.WasteResolutionStatus }),
    (0, class_validator_1.IsEnum)(waste_enums_1.WasteResolutionStatus),
    __metadata("design:type", String)
], UpdateWasteResolutionDto.prototype, "resolution_status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(emptyToUndefined),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], UpdateWasteResolutionDto.prototype, "resolution_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(trimOrNull),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", Object)
], UpdateWasteResolutionDto.prototype, "resolution_notes", void 0);
class WasteListQueryDto {
    from;
    to;
    source;
    reason;
    resolution_status;
    warehouse_id;
    product_id;
    search;
    page;
    limit;
}
exports.WasteListQueryDto = WasteListQueryDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(emptyToUndefined),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], WasteListQueryDto.prototype, "from", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(emptyToUndefined),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], WasteListQueryDto.prototype, "to", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(emptyToUndefined),
    (0, class_validator_1.IsEnum)(waste_enums_1.WasteSource),
    __metadata("design:type", String)
], WasteListQueryDto.prototype, "source", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(emptyToUndefined),
    (0, class_validator_1.IsEnum)(waste_enums_1.WasteReason),
    __metadata("design:type", String)
], WasteListQueryDto.prototype, "reason", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(emptyToUndefined),
    (0, class_validator_1.IsEnum)(waste_enums_1.WasteResolutionStatus),
    __metadata("design:type", String)
], WasteListQueryDto.prototype, "resolution_status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(emptyToUndefined),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], WasteListQueryDto.prototype, "warehouse_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(emptyToUndefined),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], WasteListQueryDto.prototype, "product_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(trimOrNull),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], WasteListQueryDto.prototype, "search", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], WasteListQueryDto.prototype, "page", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(200),
    __metadata("design:type", Number)
], WasteListQueryDto.prototype, "limit", void 0);
class WasteReportQueryDto {
    from;
    to;
    warehouse_id;
}
exports.WasteReportQueryDto = WasteReportQueryDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(emptyToUndefined),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], WasteReportQueryDto.prototype, "from", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(emptyToUndefined),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], WasteReportQueryDto.prototype, "to", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(emptyToUndefined),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], WasteReportQueryDto.prototype, "warehouse_id", void 0);
//# sourceMappingURL=waste.dto.js.map