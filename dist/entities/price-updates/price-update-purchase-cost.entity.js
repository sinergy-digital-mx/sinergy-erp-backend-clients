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
exports.PriceUpdatePurchaseCostLog = exports.PriceUpdatePurchaseCost = void 0;
const typeorm_1 = require("typeorm");
let PriceUpdatePurchaseCost = class PriceUpdatePurchaseCost {
    id;
    tenant_id;
    product_id;
    cost;
    previous_cost;
    note;
    updated_by;
    updated_at;
};
exports.PriceUpdatePurchaseCost = PriceUpdatePurchaseCost;
__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceUpdatePurchaseCost.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceUpdatePurchaseCost.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceUpdatePurchaseCost.prototype, "product_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 4 }),
    __metadata("design:type", String)
], PriceUpdatePurchaseCost.prototype, "cost", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 4, nullable: true }),
    __metadata("design:type", Object)
], PriceUpdatePurchaseCost.prototype, "previous_cost", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 160, nullable: true }),
    __metadata("design:type", Object)
], PriceUpdatePurchaseCost.prototype, "note", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], PriceUpdatePurchaseCost.prototype, "updated_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime' }),
    __metadata("design:type", Date)
], PriceUpdatePurchaseCost.prototype, "updated_at", void 0);
exports.PriceUpdatePurchaseCost = PriceUpdatePurchaseCost = __decorate([
    (0, typeorm_1.Entity)('price_update_purchase_costs'),
    (0, typeorm_1.Index)('price_update_purchase_cost_unique', ['tenant_id', 'product_id'], { unique: true })
], PriceUpdatePurchaseCost);
let PriceUpdatePurchaseCostLog = class PriceUpdatePurchaseCostLog {
    id;
    tenant_id;
    product_id;
    cost;
    note;
    created_by;
    created_at;
};
exports.PriceUpdatePurchaseCostLog = PriceUpdatePurchaseCostLog;
__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceUpdatePurchaseCostLog.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceUpdatePurchaseCostLog.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PriceUpdatePurchaseCostLog.prototype, "product_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 4 }),
    __metadata("design:type", String)
], PriceUpdatePurchaseCostLog.prototype, "cost", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 160, nullable: true }),
    __metadata("design:type", Object)
], PriceUpdatePurchaseCostLog.prototype, "note", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], PriceUpdatePurchaseCostLog.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime' }),
    __metadata("design:type", Date)
], PriceUpdatePurchaseCostLog.prototype, "created_at", void 0);
exports.PriceUpdatePurchaseCostLog = PriceUpdatePurchaseCostLog = __decorate([
    (0, typeorm_1.Entity)('price_update_purchase_cost_logs'),
    (0, typeorm_1.Index)('price_update_purchase_cost_log_index', ['tenant_id', 'product_id', 'created_at'])
], PriceUpdatePurchaseCostLog);
//# sourceMappingURL=price-update-purchase-cost.entity.js.map