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
exports.InventoryAdjustmentLine = void 0;
const typeorm_1 = require("typeorm");
const inventory_adjustment_entity_1 = require("./inventory-adjustment.entity");
const inventory_batch_entity_1 = require("../purchase-orders/inventory-batch.entity");
const product_entity_1 = require("../products/product.entity");
const uom_catalog_entity_1 = require("../uom-catalog/uom-catalog.entity");
const inventory_adjustment_enums_1 = require("./inventory-adjustment.enums");
let InventoryAdjustmentLine = class InventoryAdjustmentLine {
    id;
    inventory_adjustment;
    inventory_adjustment_id;
    line_type;
    reason;
    notes;
    source_batch;
    source_batch_id;
    source_quantity;
    product;
    product_id;
    uom;
    uom_id;
    quantity;
    unit_cost_mxn;
    evidence_photo;
    created_batch;
    created_batch_id;
    source_quantity_before_post;
    source_quantity_after_post;
    created_at;
    updated_at;
};
exports.InventoryAdjustmentLine = InventoryAdjustmentLine;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], InventoryAdjustmentLine.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => inventory_adjustment_entity_1.InventoryAdjustment, (adjustment) => adjustment.lines, {
        onDelete: 'CASCADE',
        nullable: false,
    }),
    (0, typeorm_1.JoinColumn)({ name: 'inventory_adjustment_id' }),
    __metadata("design:type", inventory_adjustment_entity_1.InventoryAdjustment)
], InventoryAdjustmentLine.prototype, "inventory_adjustment", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], InventoryAdjustmentLine.prototype, "inventory_adjustment_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: inventory_adjustment_enums_1.InventoryAdjustmentLineType }),
    __metadata("design:type", String)
], InventoryAdjustmentLine.prototype, "line_type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: inventory_adjustment_enums_1.InventoryAdjustmentReason }),
    __metadata("design:type", String)
], InventoryAdjustmentLine.prototype, "reason", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustmentLine.prototype, "notes", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => inventory_batch_entity_1.InventoryBatch, { onDelete: 'RESTRICT', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'source_batch_id' }),
    __metadata("design:type", Object)
], InventoryAdjustmentLine.prototype, "source_batch", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustmentLine.prototype, "source_batch_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 3, nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustmentLine.prototype, "source_quantity", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => product_entity_1.Product, { onDelete: 'RESTRICT', nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'product_id' }),
    __metadata("design:type", product_entity_1.Product)
], InventoryAdjustmentLine.prototype, "product", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], InventoryAdjustmentLine.prototype, "product_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => uom_catalog_entity_1.UoMCatalog, { onDelete: 'RESTRICT', nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'uom_id' }),
    __metadata("design:type", uom_catalog_entity_1.UoMCatalog)
], InventoryAdjustmentLine.prototype, "uom", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], InventoryAdjustmentLine.prototype, "uom_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 3 }),
    __metadata("design:type", Number)
], InventoryAdjustmentLine.prototype, "quantity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 16, scale: 4, nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustmentLine.prototype, "unit_cost_mxn", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustmentLine.prototype, "evidence_photo", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => inventory_batch_entity_1.InventoryBatch, { onDelete: 'RESTRICT', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'created_batch_id' }),
    __metadata("design:type", Object)
], InventoryAdjustmentLine.prototype, "created_batch", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustmentLine.prototype, "created_batch_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 3, nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustmentLine.prototype, "source_quantity_before_post", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 3, nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustmentLine.prototype, "source_quantity_after_post", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], InventoryAdjustmentLine.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], InventoryAdjustmentLine.prototype, "updated_at", void 0);
exports.InventoryAdjustmentLine = InventoryAdjustmentLine = __decorate([
    (0, typeorm_1.Entity)('inv_s_inventory_adjustment_lines'),
    (0, typeorm_1.Index)('idx_adj_line_adjustment', ['inventory_adjustment_id']),
    (0, typeorm_1.Index)('idx_adj_line_source_batch', ['source_batch_id']),
    (0, typeorm_1.Index)('idx_adj_line_created_batch', ['created_batch_id'])
], InventoryAdjustmentLine);
//# sourceMappingURL=inventory-adjustment-line.entity.js.map