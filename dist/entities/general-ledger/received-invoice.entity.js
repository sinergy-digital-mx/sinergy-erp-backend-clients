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
exports.ReceivedInvoice = void 0;
const typeorm_1 = require("typeorm");
let ReceivedInvoice = class ReceivedInvoice {
    id;
    tenant_id;
    fiscal_configuration_id;
    uuid;
    type;
    date;
    folio;
    rfc;
    name;
    description;
    payment_method;
    currency;
    total;
    xml;
    cancelled_at;
    dismissed_at;
    purchase_order_id;
    purchase_order_document_id;
    created_at;
};
exports.ReceivedInvoice = ReceivedInvoice;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], ReceivedInvoice.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ReceivedInvoice.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ReceivedInvoice.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ReceivedInvoice.prototype, "uuid", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 1 }),
    __metadata("design:type", String)
], ReceivedInvoice.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date' }),
    __metadata("design:type", String)
], ReceivedInvoice.prototype, "date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 60, nullable: true }),
    __metadata("design:type", Object)
], ReceivedInvoice.prototype, "folio", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20 }),
    __metadata("design:type", String)
], ReceivedInvoice.prototype, "rfc", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 200 }),
    __metadata("design:type", String)
], ReceivedInvoice.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 200, nullable: true }),
    __metadata("design:type", Object)
], ReceivedInvoice.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, nullable: true }),
    __metadata("design:type", Object)
], ReceivedInvoice.prototype, "payment_method", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'MXN' }),
    __metadata("design:type", String)
], ReceivedInvoice.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 2, default: 0 }),
    __metadata("design:type", Number)
], ReceivedInvoice.prototype, "total", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'mediumtext', select: false }),
    __metadata("design:type", String)
], ReceivedInvoice.prototype, "xml", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], ReceivedInvoice.prototype, "cancelled_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], ReceivedInvoice.prototype, "dismissed_at", void 0);
__decorate([
    (0, typeorm_1.Index)('idx_sat_received_purchase'),
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], ReceivedInvoice.prototype, "purchase_order_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], ReceivedInvoice.prototype, "purchase_order_document_id", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], ReceivedInvoice.prototype, "created_at", void 0);
exports.ReceivedInvoice = ReceivedInvoice = __decorate([
    (0, typeorm_1.Entity)('sat_received_invoices'),
    (0, typeorm_1.Index)('UQ_sat_received_uuid', ['fiscal_configuration_id', 'uuid'], { unique: true }),
    (0, typeorm_1.Index)('idx_sat_received_date', ['fiscal_configuration_id', 'date'])
], ReceivedInvoice);
//# sourceMappingURL=received-invoice.entity.js.map