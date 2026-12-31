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
exports.SalesOrderDeliveryDrop = void 0;
const typeorm_1 = require("typeorm");
let SalesOrderDeliveryDrop = class SalesOrderDeliveryDrop {
    id;
    tenant_id;
    sales_order_id;
    sales_order_detail_id;
    quantity;
    quantity_base;
    amount;
    source;
    source_id;
    status;
    reason;
    created_by;
    created_at;
    applied_at;
    credit_note_request_id;
};
exports.SalesOrderDeliveryDrop = SalesOrderDeliveryDrop;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], SalesOrderDeliveryDrop.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], SalesOrderDeliveryDrop.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], SalesOrderDeliveryDrop.prototype, "sales_order_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], SalesOrderDeliveryDrop.prototype, "sales_order_detail_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 3 }),
    __metadata("design:type", Number)
], SalesOrderDeliveryDrop.prototype, "quantity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 3 }),
    __metadata("design:type", Number)
], SalesOrderDeliveryDrop.prototype, "quantity_base", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 14, scale: 2, default: 0 }),
    __metadata("design:type", Number)
], SalesOrderDeliveryDrop.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 24 }),
    __metadata("design:type", String)
], SalesOrderDeliveryDrop.prototype, "source", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], SalesOrderDeliveryDrop.prototype, "source_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 12, default: 'applied' }),
    __metadata("design:type", String)
], SalesOrderDeliveryDrop.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 30, nullable: true }),
    __metadata("design:type", Object)
], SalesOrderDeliveryDrop.prototype, "reason", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], SalesOrderDeliveryDrop.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], SalesOrderDeliveryDrop.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Object)
], SalesOrderDeliveryDrop.prototype, "applied_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], SalesOrderDeliveryDrop.prototype, "credit_note_request_id", void 0);
exports.SalesOrderDeliveryDrop = SalesOrderDeliveryDrop = __decorate([
    (0, typeorm_1.Entity)('sales_order_delivery_drops'),
    (0, typeorm_1.Index)('idx_delivery_drop_order', ['tenant_id', 'sales_order_id'])
], SalesOrderDeliveryDrop);
//# sourceMappingURL=sales-order-delivery-drop.entity.js.map