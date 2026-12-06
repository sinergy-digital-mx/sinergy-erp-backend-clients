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
exports.PriceListVersionItem = void 0;
const typeorm_1 = require("typeorm");
let PriceListVersionItem = class PriceListVersionItem {
    id;
    version_id;
    product_id;
    price_list_id;
    product_uom_id;
    price;
    previous_price;
    updated_at;
};
exports.PriceListVersionItem = PriceListVersionItem;
__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceListVersionItem.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceListVersionItem.prototype, "version_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceListVersionItem.prototype, "product_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceListVersionItem.prototype, "price_list_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceListVersionItem.prototype, "product_uom_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 4 }),
    __metadata("design:type", String)
], PriceListVersionItem.prototype, "price", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 4, nullable: true }),
    __metadata("design:type", Object)
], PriceListVersionItem.prototype, "previous_price", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], PriceListVersionItem.prototype, "updated_at", void 0);
exports.PriceListVersionItem = PriceListVersionItem = __decorate([
    (0, typeorm_1.Entity)('price_list_version_items'),
    (0, typeorm_1.Index)('price_list_version_item_unique', ['version_id', 'product_id', 'price_list_id', 'product_uom_id'], {
        unique: true,
    }),
    (0, typeorm_1.Index)('price_list_version_item_list_index', ['version_id', 'price_list_id'])
], PriceListVersionItem);
//# sourceMappingURL=price-list-version-item.entity.js.map