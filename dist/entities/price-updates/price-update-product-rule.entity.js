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
exports.PriceUpdateProductRule = void 0;
const typeorm_1 = require("typeorm");
let PriceUpdateProductRule = class PriceUpdateProductRule {
    id;
    tenant_id;
    product_id;
    cost_unit;
    cost_divisor;
    rounding;
    margins;
    mirrors;
    source_product_id;
    source_operation;
    source_value;
    updated_at;
};
exports.PriceUpdateProductRule = PriceUpdateProductRule;
__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceUpdateProductRule.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceUpdateProductRule.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceUpdateProductRule.prototype, "product_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 40, nullable: true }),
    __metadata("design:type", Object)
], PriceUpdateProductRule.prototype, "cost_unit", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 4, default: 1 }),
    __metadata("design:type", String)
], PriceUpdateProductRule.prototype, "cost_divisor", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 12, default: 'cost_unit' }),
    __metadata("design:type", String)
], PriceUpdateProductRule.prototype, "rounding", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Object)
], PriceUpdateProductRule.prototype, "margins", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Object)
], PriceUpdateProductRule.prototype, "mirrors", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], PriceUpdateProductRule.prototype, "source_product_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 10, nullable: true }),
    __metadata("design:type", Object)
], PriceUpdateProductRule.prototype, "source_operation", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 4, nullable: true }),
    __metadata("design:type", Object)
], PriceUpdateProductRule.prototype, "source_value", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], PriceUpdateProductRule.prototype, "updated_at", void 0);
exports.PriceUpdateProductRule = PriceUpdateProductRule = __decorate([
    (0, typeorm_1.Entity)('price_update_product_rules'),
    (0, typeorm_1.Index)('price_update_product_rule_unique', ['tenant_id', 'product_id'], { unique: true }),
    (0, typeorm_1.Index)('price_update_product_rule_source_index', ['tenant_id', 'source_product_id'])
], PriceUpdateProductRule);
//# sourceMappingURL=price-update-product-rule.entity.js.map