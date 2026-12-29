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
exports.OrderDocument = exports.ORDER_DOCUMENT_KINDS = void 0;
const typeorm_1 = require("typeorm");
exports.ORDER_DOCUMENT_KINDS = ['RE', 'CN', 'CR', 'N'];
let OrderDocument = class OrderDocument {
    id;
    tenant_id;
    fiscal_configuration_id;
    sales_order_id;
    kind;
    number;
    electronic_invoice_id;
    collects_cash;
    redelivery_id;
    created_by;
    created_at;
    cancelled_at;
    cancelled_by;
};
exports.OrderDocument = OrderDocument;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], OrderDocument.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], OrderDocument.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], OrderDocument.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], OrderDocument.prototype, "sales_order_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 2 }),
    __metadata("design:type", String)
], OrderDocument.prototype, "kind", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', unsigned: true }),
    __metadata("design:type", Number)
], OrderDocument.prototype, "number", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], OrderDocument.prototype, "electronic_invoice_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], OrderDocument.prototype, "collects_cash", void 0);
__decorate([
    (0, typeorm_1.Index)('idx_order_documents_redelivery'),
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], OrderDocument.prototype, "redelivery_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], OrderDocument.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], OrderDocument.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Object)
], OrderDocument.prototype, "cancelled_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], OrderDocument.prototype, "cancelled_by", void 0);
exports.OrderDocument = OrderDocument = __decorate([
    (0, typeorm_1.Entity)('order_documents'),
    (0, typeorm_1.Index)('uq_order_documents_number', ['tenant_id', 'kind', 'number', 'sales_order_id'], { unique: true }),
    (0, typeorm_1.Index)('idx_order_documents_order', ['tenant_id', 'sales_order_id'])
], OrderDocument);
//# sourceMappingURL=order-document.entity.js.map