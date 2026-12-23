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
exports.SalesOrderRedelivery = void 0;
const typeorm_1 = require("typeorm");
const sales_order_redelivery_line_entity_1 = require("./sales-order-redelivery-line.entity");
let SalesOrderRedelivery = class SalesOrderRedelivery {
    id;
    tenant_id;
    sales_order_id;
    number;
    status;
    source_shipping_stop_id;
    created_by;
    created_at;
    closed_at;
    lines;
};
exports.SalesOrderRedelivery = SalesOrderRedelivery;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], SalesOrderRedelivery.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], SalesOrderRedelivery.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], SalesOrderRedelivery.prototype, "sales_order_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], SalesOrderRedelivery.prototype, "number", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 12, default: 'open' }),
    __metadata("design:type", String)
], SalesOrderRedelivery.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], SalesOrderRedelivery.prototype, "source_shipping_stop_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], SalesOrderRedelivery.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], SalesOrderRedelivery.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Object)
], SalesOrderRedelivery.prototype, "closed_at", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => sales_order_redelivery_line_entity_1.SalesOrderRedeliveryLine, (line) => line.redelivery),
    __metadata("design:type", Array)
], SalesOrderRedelivery.prototype, "lines", void 0);
exports.SalesOrderRedelivery = SalesOrderRedelivery = __decorate([
    (0, typeorm_1.Entity)('sales_order_redeliveries'),
    (0, typeorm_1.Index)('uq_redelivery_order_number', ['sales_order_id', 'number'], { unique: true }),
    (0, typeorm_1.Index)('idx_redelivery_tenant_status', ['tenant_id', 'status'])
], SalesOrderRedelivery);
//# sourceMappingURL=sales-order-redelivery.entity.js.map