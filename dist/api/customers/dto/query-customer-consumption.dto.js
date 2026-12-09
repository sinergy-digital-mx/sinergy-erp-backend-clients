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
exports.QueryCustomerConsumptionDto = exports.CONSUMPTION_PERIOD_WEEKS = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
exports.CONSUMPTION_PERIOD_WEEKS = [8, 12, 26];
class QueryCustomerConsumptionDto {
    weeks = 12;
}
exports.QueryCustomerConsumptionDto = QueryCustomerConsumptionDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        default: 12,
        enum: exports.CONSUMPTION_PERIOD_WEEKS,
        description: 'Semanas hacia atrás que se toman para el promedio (8, 12 o 26)',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsIn)(exports.CONSUMPTION_PERIOD_WEEKS),
    __metadata("design:type", Number)
], QueryCustomerConsumptionDto.prototype, "weeks", void 0);
//# sourceMappingURL=query-customer-consumption.dto.js.map