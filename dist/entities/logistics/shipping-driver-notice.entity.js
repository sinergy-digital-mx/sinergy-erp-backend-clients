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
exports.ShippingDriverNotice = exports.DRIVER_NOTICE_KINDS = void 0;
const typeorm_1 = require("typeorm");
exports.DRIVER_NOTICE_KINDS = [
    'stop_removed',
    'stop_added',
    'trip_removed',
    'trip_assigned',
    'trip_cancelled',
];
let ShippingDriverNotice = class ShippingDriverNotice {
    id;
    tenant_id;
    driver_id;
    shipping_id;
    sales_order_id;
    kind;
    message;
    created_by;
    acknowledged_at;
    created_at;
};
exports.ShippingDriverNotice = ShippingDriverNotice;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], ShippingDriverNotice.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ShippingDriverNotice.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ShippingDriverNotice.prototype, "driver_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], ShippingDriverNotice.prototype, "shipping_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], ShippingDriverNotice.prototype, "sales_order_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20 }),
    __metadata("design:type", String)
], ShippingDriverNotice.prototype, "kind", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500 }),
    __metadata("design:type", String)
], ShippingDriverNotice.prototype, "message", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], ShippingDriverNotice.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Object)
], ShippingDriverNotice.prototype, "acknowledged_at", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], ShippingDriverNotice.prototype, "created_at", void 0);
exports.ShippingDriverNotice = ShippingDriverNotice = __decorate([
    (0, typeorm_1.Entity)('shipping_driver_notices'),
    (0, typeorm_1.Index)('idx_driver_notices_pending', ['tenant_id', 'driver_id', 'acknowledged_at'])
], ShippingDriverNotice);
//# sourceMappingURL=shipping-driver-notice.entity.js.map