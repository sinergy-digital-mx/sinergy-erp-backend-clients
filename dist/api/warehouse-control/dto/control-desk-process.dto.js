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
exports.DispatchControlDeskJobDto = exports.UpdateWarehouseStorageKindDto = exports.UpdateControlDeskSettingsDto = void 0;
const class_validator_1 = require("class-validator");
class UpdateControlDeskSettingsDto {
    planner_shipments;
    confirm_assembly_start;
    storage_positions;
    realtime;
    backorder_on_shortage;
    redelivery_on_return;
}
exports.UpdateControlDeskSettingsDto = UpdateControlDeskSettingsDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateControlDeskSettingsDto.prototype, "planner_shipments", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateControlDeskSettingsDto.prototype, "confirm_assembly_start", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateControlDeskSettingsDto.prototype, "storage_positions", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateControlDeskSettingsDto.prototype, "realtime", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateControlDeskSettingsDto.prototype, "backorder_on_shortage", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateControlDeskSettingsDto.prototype, "redelivery_on_return", void 0);
class UpdateWarehouseStorageKindDto {
    storage_kind;
}
exports.UpdateWarehouseStorageKindDto = UpdateWarehouseStorageKindDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['cold', 'dry', null]),
    __metadata("design:type", Object)
], UpdateWarehouseStorageKindDto.prototype, "storage_kind", void 0);
class DispatchControlDeskJobDto {
    action;
    position_id;
    truck_id;
    driver_id;
}
exports.DispatchControlDeskJobDto = DispatchControlDeskJobDto;
__decorate([
    (0, class_validator_1.IsIn)(['load', 'store']),
    __metadata("design:type", String)
], DispatchControlDeskJobDto.prototype, "action", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], DispatchControlDeskJobDto.prototype, "position_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], DispatchControlDeskJobDto.prototype, "truck_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], DispatchControlDeskJobDto.prototype, "driver_id", void 0);
//# sourceMappingURL=control-desk-process.dto.js.map