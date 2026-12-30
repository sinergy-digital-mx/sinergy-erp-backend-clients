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
exports.PriceListVersionCost = void 0;
const typeorm_1 = require("typeorm");
let PriceListVersionCost = class PriceListVersionCost {
    id;
    version_id;
    product_id;
    cost_1;
    cost_2;
    average_cost;
    average_is_manual;
    previous_average_cost;
    purchase_1_folio;
    purchase_1_at;
    purchase_2_folio;
    purchase_2_at;
    note;
    purchase_cost;
    purchase_cost_at;
    is_reference;
    updated_at;
};
exports.PriceListVersionCost = PriceListVersionCost;
__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceListVersionCost.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceListVersionCost.prototype, "version_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceListVersionCost.prototype, "product_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 4, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionCost.prototype, "cost_1", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 4, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionCost.prototype, "cost_2", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 4, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionCost.prototype, "average_cost", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'tinyint', width: 1, default: 0 }),
    __metadata("design:type", Boolean)
], PriceListVersionCost.prototype, "average_is_manual", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 4, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionCost.prototype, "previous_average_cost", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 60, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionCost.prototype, "purchase_1_folio", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionCost.prototype, "purchase_1_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 60, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionCost.prototype, "purchase_2_folio", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionCost.prototype, "purchase_2_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 160, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionCost.prototype, "note", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 4, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionCost.prototype, "purchase_cost", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionCost.prototype, "purchase_cost_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'tinyint', width: 1, default: 0 }),
    __metadata("design:type", Boolean)
], PriceListVersionCost.prototype, "is_reference", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], PriceListVersionCost.prototype, "updated_at", void 0);
exports.PriceListVersionCost = PriceListVersionCost = __decorate([
    (0, typeorm_1.Entity)('price_list_version_costs'),
    (0, typeorm_1.Index)('price_list_version_cost_unique', ['version_id', 'product_id'], { unique: true })
], PriceListVersionCost);
//# sourceMappingURL=price-list-version-cost.entity.js.map