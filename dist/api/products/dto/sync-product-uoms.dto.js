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
exports.SyncProductUoMsDto = exports.SyncProductUoMItemDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class SyncProductUoMItemDto {
    id;
    uom_catalog_id;
    factor;
    is_base;
    parent_uom_id;
}
exports.SyncProductUoMItemDto = SyncProductUoMItemDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'product_uoms.id; vacío para una unidad nueva' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", Object)
], SyncProductUoMItemDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'uom_catalog.id' }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SyncProductUoMItemDto.prototype, "uom_catalog_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 9, description: 'Cuántas unidades base contiene (entero ≥ 1). La base siempre es 1.' }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], SyncProductUoMItemDto.prototype, "factor", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], SyncProductUoMItemDto.prototype, "is_base", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Unidad padre: uom_catalog.id (o product_uoms.id de otra fila guardada del producto).',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", Object)
], SyncProductUoMItemDto.prototype, "parent_uom_id", void 0);
class SyncProductUoMsDto {
    uoms;
}
exports.SyncProductUoMsDto = SyncProductUoMsDto;
__decorate([
    (0, swagger_1.ApiProperty)({ type: [SyncProductUoMItemDto] }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ArrayMaxSize)(30),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => SyncProductUoMItemDto),
    __metadata("design:type", Array)
], SyncProductUoMsDto.prototype, "uoms", void 0);
//# sourceMappingURL=sync-product-uoms.dto.js.map