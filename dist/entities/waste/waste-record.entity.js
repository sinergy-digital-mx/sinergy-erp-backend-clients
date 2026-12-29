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
exports.WasteRecord = void 0;
const typeorm_1 = require("typeorm");
const product_entity_1 = require("../products/product.entity");
const warehouse_entity_1 = require("../warehouse/warehouse.entity");
const uom_catalog_entity_1 = require("../uom-catalog/uom-catalog.entity");
const inventory_batch_entity_1 = require("../purchase-orders/inventory-batch.entity");
const user_entity_1 = require("../users/user.entity");
const waste_enums_1 = require("./waste.enums");
let WasteRecord = class WasteRecord {
    id;
    tenant_id;
    number;
    folio;
    series;
    source;
    product;
    product_id;
    inventory_batch;
    inventory_batch_id;
    warehouse;
    warehouse_id;
    quantity;
    uom;
    uom_id;
    unit_cost;
    total_cost;
    reason;
    notes;
    evidence_url;
    purchase_order_id;
    purchase_order_detail_id;
    purchase_order_reception_id;
    vendor_id;
    resolution_status;
    resolution_date;
    resolution_notes;
    resolved_by;
    occurred_at;
    created_by_user;
    created_by;
    created_at;
    updated_at;
};
exports.WasteRecord = WasteRecord;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], WasteRecord.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], WasteRecord.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], WasteRecord.prototype, "number", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 20 }),
    __metadata("design:type", String)
], WasteRecord.prototype, "folio", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 8, default: '' }),
    __metadata("design:type", String)
], WasteRecord.prototype, "series", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: waste_enums_1.WasteSource }),
    __metadata("design:type", String)
], WasteRecord.prototype, "source", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => product_entity_1.Product, { onDelete: 'RESTRICT', nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'product_id' }),
    __metadata("design:type", product_entity_1.Product)
], WasteRecord.prototype, "product", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], WasteRecord.prototype, "product_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => inventory_batch_entity_1.InventoryBatch, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'inventory_batch_id' }),
    __metadata("design:type", Object)
], WasteRecord.prototype, "inventory_batch", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], WasteRecord.prototype, "inventory_batch_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => warehouse_entity_1.Warehouse, { onDelete: 'RESTRICT', nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'warehouse_id' }),
    __metadata("design:type", warehouse_entity_1.Warehouse)
], WasteRecord.prototype, "warehouse", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], WasteRecord.prototype, "warehouse_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 3 }),
    __metadata("design:type", Number)
], WasteRecord.prototype, "quantity", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => uom_catalog_entity_1.UoMCatalog, { onDelete: 'RESTRICT', nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'uom_id' }),
    __metadata("design:type", uom_catalog_entity_1.UoMCatalog)
], WasteRecord.prototype, "uom", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], WasteRecord.prototype, "uom_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 4, nullable: true }),
    __metadata("design:type", Object)
], WasteRecord.prototype, "unit_cost", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 2, nullable: true }),
    __metadata("design:type", Object)
], WasteRecord.prototype, "total_cost", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: waste_enums_1.WasteReason }),
    __metadata("design:type", String)
], WasteRecord.prototype, "reason", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], WasteRecord.prototype, "notes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, nullable: true }),
    __metadata("design:type", Object)
], WasteRecord.prototype, "evidence_url", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], WasteRecord.prototype, "purchase_order_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], WasteRecord.prototype, "purchase_order_detail_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], WasteRecord.prototype, "purchase_order_reception_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], WasteRecord.prototype, "vendor_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: waste_enums_1.WasteResolutionStatus, nullable: true }),
    __metadata("design:type", Object)
], WasteRecord.prototype, "resolution_status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true }),
    __metadata("design:type", Object)
], WasteRecord.prototype, "resolution_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], WasteRecord.prototype, "resolution_notes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], WasteRecord.prototype, "resolved_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], WasteRecord.prototype, "occurred_at", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'created_by' }),
    __metadata("design:type", Object)
], WasteRecord.prototype, "created_by_user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], WasteRecord.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], WasteRecord.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], WasteRecord.prototype, "updated_at", void 0);
exports.WasteRecord = WasteRecord = __decorate([
    (0, typeorm_1.Entity)('inv_s_waste_records'),
    (0, typeorm_1.Index)('idx_waste_tenant_date', ['tenant_id', 'occurred_at']),
    (0, typeorm_1.Index)('idx_waste_product', ['tenant_id', 'product_id']),
    (0, typeorm_1.Index)('idx_waste_batch', ['tenant_id', 'inventory_batch_id']),
    (0, typeorm_1.Index)('idx_waste_purchase_order', ['tenant_id', 'purchase_order_id']),
    (0, typeorm_1.Index)('uq_waste_number', ['tenant_id', 'series', 'number'], { unique: true })
], WasteRecord);
//# sourceMappingURL=waste-record.entity.js.map