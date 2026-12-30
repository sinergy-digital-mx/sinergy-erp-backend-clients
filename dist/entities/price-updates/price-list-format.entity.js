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
exports.PriceListFormat = void 0;
const typeorm_1 = require("typeorm");
let PriceListFormat = class PriceListFormat {
    id;
    tenant_id;
    price_list_id;
    customer_id;
    layout;
    instructions;
    sample_key;
    sample_name;
    sample_mime;
    updated_by;
    created_at;
    updated_at;
};
exports.PriceListFormat = PriceListFormat;
__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceListFormat.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceListFormat.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceListFormat.prototype, "price_list_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, default: '' }),
    __metadata("design:type", String)
], PriceListFormat.prototype, "customer_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json' }),
    __metadata("design:type", Object)
], PriceListFormat.prototype, "layout", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], PriceListFormat.prototype, "instructions", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, nullable: true }),
    __metadata("design:type", Object)
], PriceListFormat.prototype, "sample_key", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], PriceListFormat.prototype, "sample_name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", Object)
], PriceListFormat.prototype, "sample_mime", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], PriceListFormat.prototype, "updated_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], PriceListFormat.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], PriceListFormat.prototype, "updated_at", void 0);
exports.PriceListFormat = PriceListFormat = __decorate([
    (0, typeorm_1.Entity)('price_list_formats'),
    (0, typeorm_1.Index)('price_list_format_unique', ['tenant_id', 'price_list_id', 'customer_id'], { unique: true })
], PriceListFormat);
//# sourceMappingURL=price-list-format.entity.js.map