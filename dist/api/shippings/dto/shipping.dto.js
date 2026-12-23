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
exports.StampCartaPorteDto = exports.MoveShippingStopDto = exports.UpdateShippingCrewDto = exports.QueryAvailableShippingOrdersDto = exports.QueryShippingDto = exports.QueryDriversDto = exports.ResolveOrdersDto = exports.SetShippingStopAddressDto = exports.UpdateShippingStatusDto = exports.AddShippingTransfersDto = exports.AddShippingStopsDto = exports.PreviewShippingDto = exports.CreateShippingDto = exports.ShippingOrderItemDto = void 0;
const class_validator_1 = require("class-validator");
const class_transformer_1 = require("class-transformer");
class ShippingOrderItemDto {
    sales_order_id;
    stop_sequence;
    customer_address_id;
}
exports.ShippingOrderItemDto = ShippingOrderItemDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], ShippingOrderItemDto.prototype, "sales_order_id", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], ShippingOrderItemDto.prototype, "stop_sequence", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], ShippingOrderItemDto.prototype, "customer_address_id", void 0);
class CreateShippingDto {
    shipping_date;
    driver_id;
    truck_id;
    billing_branch_id;
    notes;
    orders;
    inventory_transfer_ids;
}
exports.CreateShippingDto = CreateShippingDto;
__decorate([
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateShippingDto.prototype, "shipping_date", void 0);
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateShippingDto.prototype, "driver_id", void 0);
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateShippingDto.prototype, "truck_id", void 0);
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateShippingDto.prototype, "billing_branch_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateShippingDto.prototype, "notes", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => ShippingOrderItemDto),
    __metadata("design:type", Array)
], CreateShippingDto.prototype, "orders", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsUUID)('4', { each: true }),
    __metadata("design:type", Array)
], CreateShippingDto.prototype, "inventory_transfer_ids", void 0);
class PreviewShippingDto {
    billing_branch_id;
    orders;
}
exports.PreviewShippingDto = PreviewShippingDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], PreviewShippingDto.prototype, "billing_branch_id", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => ShippingOrderItemDto),
    __metadata("design:type", Array)
], PreviewShippingDto.prototype, "orders", void 0);
class AddShippingStopsDto {
    orders;
}
exports.AddShippingStopsDto = AddShippingStopsDto;
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => ShippingOrderItemDto),
    __metadata("design:type", Array)
], AddShippingStopsDto.prototype, "orders", void 0);
class AddShippingTransfersDto {
    inventory_transfer_ids;
}
exports.AddShippingTransfersDto = AddShippingTransfersDto;
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.IsUUID)('4', { each: true }),
    __metadata("design:type", Array)
], AddShippingTransfersDto.prototype, "inventory_transfer_ids", void 0);
class UpdateShippingStatusDto {
    status;
}
exports.UpdateShippingStatusDto = UpdateShippingStatusDto;
__decorate([
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateShippingStatusDto.prototype, "status", void 0);
class SetShippingStopAddressDto {
    customer_address_id;
}
exports.SetShippingStopAddressDto = SetShippingStopAddressDto;
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], SetShippingStopAddressDto.prototype, "customer_address_id", void 0);
class ResolveOrdersDto {
    sales_order_ids;
}
exports.ResolveOrdersDto = ResolveOrdersDto;
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.IsUUID)('4', { each: true }),
    __metadata("design:type", Array)
], ResolveOrdersDto.prototype, "sales_order_ids", void 0);
class QueryDriversDto {
    billing_branch_id;
}
exports.QueryDriversDto = QueryDriversDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryDriversDto.prototype, "billing_branch_id", void 0);
class QueryShippingDto {
    page = 1;
    limit = 20;
    status;
    driver_id;
    truck_id;
    billing_branch_id;
    involved_billing_branch_id;
    involved_billing_branch_ids;
    origin_warehouse_id;
    date_from;
    date_to;
}
exports.QueryShippingDto = QueryShippingDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], QueryShippingDto.prototype, "page", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], QueryShippingDto.prototype, "limit", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], QueryShippingDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryShippingDto.prototype, "driver_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryShippingDto.prototype, "truck_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryShippingDto.prototype, "billing_branch_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryShippingDto.prototype, "involved_billing_branch_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], QueryShippingDto.prototype, "involved_billing_branch_ids", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryShippingDto.prototype, "origin_warehouse_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], QueryShippingDto.prototype, "date_from", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], QueryShippingDto.prototype, "date_to", void 0);
class QueryAvailableShippingOrdersDto {
    billing_branch_id;
    fiscal_configuration_id;
    search;
    page = 1;
    limit = 50;
}
exports.QueryAvailableShippingOrdersDto = QueryAvailableShippingOrdersDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryAvailableShippingOrdersDto.prototype, "billing_branch_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], QueryAvailableShippingOrdersDto.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], QueryAvailableShippingOrdersDto.prototype, "search", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], QueryAvailableShippingOrdersDto.prototype, "page", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], QueryAvailableShippingOrdersDto.prototype, "limit", void 0);
class UpdateShippingCrewDto {
    driver_id;
    truck_id;
}
exports.UpdateShippingCrewDto = UpdateShippingCrewDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], UpdateShippingCrewDto.prototype, "driver_id", void 0);
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], UpdateShippingCrewDto.prototype, "truck_id", void 0);
class MoveShippingStopDto {
    target_shipping_id;
}
exports.MoveShippingStopDto = MoveShippingStopDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", Object)
], MoveShippingStopDto.prototype, "target_shipping_id", void 0);
class StampCartaPorteDto {
    peso_bruto_kg;
    environment;
    distances_km;
}
exports.StampCartaPorteDto = StampCartaPorteDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.001),
    __metadata("design:type", Number)
], StampCartaPorteDto.prototype, "peso_bruto_kg", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(['demo', 'production']),
    __metadata("design:type", String)
], StampCartaPorteDto.prototype, "environment", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], StampCartaPorteDto.prototype, "distances_km", void 0);
//# sourceMappingURL=shipping.dto.js.map