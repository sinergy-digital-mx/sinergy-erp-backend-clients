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
exports.ShippingStopLine = exports.STOP_LINE_PENDING_ACTIONS = void 0;
const typeorm_1 = require("typeorm");
const shipping_stop_entity_1 = require("./shipping-stop.entity");
exports.STOP_LINE_PENDING_ACTIONS = ['redeliver', 'drop'];
let ShippingStopLine = class ShippingStopLine {
    id;
    tenant_id;
    shipping_stop;
    shipping_stop_id;
    sales_order_detail_id;
    product_id;
    ordered_quantity;
    reported_delivered_quantity;
    reported_returned_quantity;
    reported_reason;
    reported_notes;
    delivered_quantity;
    returned_good_quantity;
    returned_damaged_quantity;
    approved_reason;
    approved_notes;
    pending_action;
    restocked_quantity;
    waste_status;
    waste_reference_id;
    created_at;
    updated_at;
};
exports.ShippingStopLine = ShippingStopLine;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], ShippingStopLine.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ShippingStopLine.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => shipping_stop_entity_1.ShippingStop, { onDelete: 'CASCADE', nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'shipping_stop_id' }),
    __metadata("design:type", shipping_stop_entity_1.ShippingStop)
], ShippingStopLine.prototype, "shipping_stop", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ShippingStopLine.prototype, "shipping_stop_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ShippingStopLine.prototype, "sales_order_detail_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], ShippingStopLine.prototype, "product_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 3, default: 0 }),
    __metadata("design:type", Number)
], ShippingStopLine.prototype, "ordered_quantity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 3, nullable: true }),
    __metadata("design:type", Object)
], ShippingStopLine.prototype, "reported_delivered_quantity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 3, nullable: true }),
    __metadata("design:type", Object)
], ShippingStopLine.prototype, "reported_returned_quantity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 30, nullable: true }),
    __metadata("design:type", Object)
], ShippingStopLine.prototype, "reported_reason", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 300, nullable: true }),
    __metadata("design:type", Object)
], ShippingStopLine.prototype, "reported_notes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 3, nullable: true }),
    __metadata("design:type", Object)
], ShippingStopLine.prototype, "delivered_quantity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 3, nullable: true }),
    __metadata("design:type", Object)
], ShippingStopLine.prototype, "returned_good_quantity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 3, nullable: true }),
    __metadata("design:type", Object)
], ShippingStopLine.prototype, "returned_damaged_quantity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 30, nullable: true }),
    __metadata("design:type", Object)
], ShippingStopLine.prototype, "approved_reason", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 300, nullable: true }),
    __metadata("design:type", Object)
], ShippingStopLine.prototype, "approved_notes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 12, nullable: true }),
    __metadata("design:type", Object)
], ShippingStopLine.prototype, "pending_action", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 3, default: 0 }),
    __metadata("design:type", Number)
], ShippingStopLine.prototype, "restocked_quantity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20, nullable: true }),
    __metadata("design:type", Object)
], ShippingStopLine.prototype, "waste_status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], ShippingStopLine.prototype, "waste_reference_id", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], ShippingStopLine.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], ShippingStopLine.prototype, "updated_at", void 0);
exports.ShippingStopLine = ShippingStopLine = __decorate([
    (0, typeorm_1.Entity)('shipping_stop_lines'),
    (0, typeorm_1.Index)('idx_shipping_stop_lines_tenant', ['tenant_id']),
    (0, typeorm_1.Index)('uq_shipping_stop_lines_detail', ['shipping_stop_id', 'sales_order_detail_id'], { unique: true })
], ShippingStopLine);
//# sourceMappingURL=shipping-stop-line.entity.js.map