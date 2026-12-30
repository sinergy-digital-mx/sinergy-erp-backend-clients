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
exports.UpdatePosSettingsDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
class UpdatePosSettingsDto {
    weigh_enabled;
    cancel_needs_approval;
}
exports.UpdatePosSettingsDto = UpdatePosSettingsDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: true, description: 'Pesar en el POS los productos que se pueden pesar.' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdatePosSettingsDto.prototype, "weigh_enabled", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: false, description: 'Solo un gerente cancela ventas y anticipos; los demás lo solicitan.' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdatePosSettingsDto.prototype, "cancel_needs_approval", void 0);
//# sourceMappingURL=update-pos-settings.dto.js.map