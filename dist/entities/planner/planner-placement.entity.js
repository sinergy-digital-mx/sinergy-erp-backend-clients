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
exports.PlannerPlacement = void 0;
const typeorm_1 = require("typeorm");
const tenant_entity_1 = require("../rbac/tenant.entity");
const sales_order_entity_1 = require("../sales-orders/sales-order.entity");
let PlannerPlacement = class PlannerPlacement {
    id;
    tenant;
    tenant_id;
    sales_order;
    sales_order_id;
    planned_date;
    sort_order;
    planner_shipment_id;
    created_at;
    updated_at;
};
exports.PlannerPlacement = PlannerPlacement;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], PlannerPlacement.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => tenant_entity_1.RBACTenant, { onDelete: 'CASCADE', nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'tenant_id' }),
    __metadata("design:type", tenant_entity_1.RBACTenant)
], PlannerPlacement.prototype, "tenant", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PlannerPlacement.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => sales_order_entity_1.SalesOrder, { onDelete: 'CASCADE', nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'sales_order_id' }),
    __metadata("design:type", sales_order_entity_1.SalesOrder)
], PlannerPlacement.prototype, "sales_order", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], PlannerPlacement.prototype, "sales_order_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true }),
    __metadata("design:type", Object)
], PlannerPlacement.prototype, "planned_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], PlannerPlacement.prototype, "sort_order", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 36, nullable: true }),
    __metadata("design:type", Object)
], PlannerPlacement.prototype, "planner_shipment_id", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], PlannerPlacement.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], PlannerPlacement.prototype, "updated_at", void 0);
exports.PlannerPlacement = PlannerPlacement = __decorate([
    (0, typeorm_1.Entity)('planner_placements'),
    (0, typeorm_1.Index)('uq_planner_placements_order', ['tenant_id', 'sales_order_id'], { unique: true }),
    (0, typeorm_1.Index)('idx_planner_placements_day', ['tenant_id', 'planned_date', 'sort_order'])
], PlannerPlacement);
//# sourceMappingURL=planner-placement.entity.js.map