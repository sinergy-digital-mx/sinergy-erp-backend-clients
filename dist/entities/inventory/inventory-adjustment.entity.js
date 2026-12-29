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
exports.InventoryAdjustment = void 0;
const typeorm_1 = require("typeorm");
const tenant_entity_1 = require("../rbac/tenant.entity");
const warehouse_entity_1 = require("../warehouse/warehouse.entity");
const user_entity_1 = require("../users/user.entity");
const inventory_adjustment_enums_1 = require("./inventory-adjustment.enums");
const inventory_adjustment_line_entity_1 = require("./inventory-adjustment-line.entity");
let InventoryAdjustment = class InventoryAdjustment {
    id;
    tenant;
    tenant_id;
    folio;
    warehouse;
    warehouse_id;
    status;
    notes;
    created_by_user;
    created_by;
    created_at;
    updated_at;
    submitted_by_user;
    submitted_by;
    submitted_at;
    authorized_by_user;
    authorized_by;
    authorized_at;
    authorization_notes;
    rejected_by_user;
    rejected_by;
    rejected_at;
    rejection_reason;
    cancelled_by_user;
    cancelled_by;
    cancelled_at;
    cancellation_reason;
    lines;
};
exports.InventoryAdjustment = InventoryAdjustment;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], InventoryAdjustment.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => tenant_entity_1.RBACTenant, { onDelete: 'CASCADE', nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'tenant_id' }),
    __metadata("design:type", tenant_entity_1.RBACTenant)
], InventoryAdjustment.prototype, "tenant", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], InventoryAdjustment.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 20 }),
    __metadata("design:type", String)
], InventoryAdjustment.prototype, "folio", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => warehouse_entity_1.Warehouse, { onDelete: 'RESTRICT', nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'warehouse_id' }),
    __metadata("design:type", warehouse_entity_1.Warehouse)
], InventoryAdjustment.prototype, "warehouse", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], InventoryAdjustment.prototype, "warehouse_id", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: inventory_adjustment_enums_1.InventoryAdjustmentStatus,
        default: inventory_adjustment_enums_1.InventoryAdjustmentStatus.DRAFT,
    }),
    __metadata("design:type", String)
], InventoryAdjustment.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustment.prototype, "notes", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'RESTRICT', nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'created_by' }),
    __metadata("design:type", user_entity_1.User)
], InventoryAdjustment.prototype, "created_by_user", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], InventoryAdjustment.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], InventoryAdjustment.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], InventoryAdjustment.prototype, "updated_at", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'RESTRICT', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'submitted_by' }),
    __metadata("design:type", Object)
], InventoryAdjustment.prototype, "submitted_by_user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustment.prototype, "submitted_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustment.prototype, "submitted_at", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'RESTRICT', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'authorized_by' }),
    __metadata("design:type", Object)
], InventoryAdjustment.prototype, "authorized_by_user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustment.prototype, "authorized_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustment.prototype, "authorized_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustment.prototype, "authorization_notes", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'RESTRICT', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'rejected_by' }),
    __metadata("design:type", Object)
], InventoryAdjustment.prototype, "rejected_by_user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustment.prototype, "rejected_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustment.prototype, "rejected_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustment.prototype, "rejection_reason", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'RESTRICT', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'cancelled_by' }),
    __metadata("design:type", Object)
], InventoryAdjustment.prototype, "cancelled_by_user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustment.prototype, "cancelled_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustment.prototype, "cancelled_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], InventoryAdjustment.prototype, "cancellation_reason", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => inventory_adjustment_line_entity_1.InventoryAdjustmentLine, (line) => line.inventory_adjustment),
    __metadata("design:type", Array)
], InventoryAdjustment.prototype, "lines", void 0);
exports.InventoryAdjustment = InventoryAdjustment = __decorate([
    (0, typeorm_1.Entity)('inv_s_inventory_adjustments'),
    (0, typeorm_1.Index)('idx_adj_tenant_status', ['tenant_id', 'status']),
    (0, typeorm_1.Index)('uq_adj_folio', ['tenant_id', 'folio'], { unique: true }),
    (0, typeorm_1.Index)('idx_adj_warehouse', ['warehouse_id']),
    (0, typeorm_1.Index)('idx_adj_created_at', ['created_at'])
], InventoryAdjustment);
//# sourceMappingURL=inventory-adjustment.entity.js.map