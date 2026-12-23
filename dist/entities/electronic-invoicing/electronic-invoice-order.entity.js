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
exports.ElectronicInvoiceOrder = void 0;
const typeorm_1 = require("typeorm");
let ElectronicInvoiceOrder = class ElectronicInvoiceOrder {
    id;
    tenant_id;
    electronic_invoice_id;
    sales_order_id;
    amount;
    created_at;
};
exports.ElectronicInvoiceOrder = ElectronicInvoiceOrder;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], ElectronicInvoiceOrder.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ElectronicInvoiceOrder.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ElectronicInvoiceOrder.prototype, "electronic_invoice_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ElectronicInvoiceOrder.prototype, "sales_order_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 14, scale: 2, default: 0 }),
    __metadata("design:type", String)
], ElectronicInvoiceOrder.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], ElectronicInvoiceOrder.prototype, "created_at", void 0);
exports.ElectronicInvoiceOrder = ElectronicInvoiceOrder = __decorate([
    (0, typeorm_1.Entity)('electronic_invoice_orders'),
    (0, typeorm_1.Index)('uq_electronic_invoice_order', ['electronic_invoice_id', 'sales_order_id'], { unique: true }),
    (0, typeorm_1.Index)('idx_electronic_invoice_order_sales', ['tenant_id', 'sales_order_id'])
], ElectronicInvoiceOrder);
//# sourceMappingURL=electronic-invoice-order.entity.js.map