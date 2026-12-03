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
exports.NotificationDelivery = void 0;
const typeorm_1 = require("typeorm");
const tenant_entity_1 = require("../rbac/tenant.entity");
const notification_rule_entity_1 = require("./notification-rule.entity");
let NotificationDelivery = class NotificationDelivery {
    id;
    tenant;
    tenant_id;
    rule;
    rule_id;
    customer_id;
    contract_id;
    channel;
    status;
    trigger;
    slot_key;
    recipient;
    error_message;
    whatsapp_message_id;
    payload;
    created_by;
    created_at;
};
exports.NotificationDelivery = NotificationDelivery;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], NotificationDelivery.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => tenant_entity_1.RBACTenant, { onDelete: 'CASCADE', nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'tenant_id' }),
    __metadata("design:type", tenant_entity_1.RBACTenant)
], NotificationDelivery.prototype, "tenant", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], NotificationDelivery.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => notification_rule_entity_1.NotificationRule, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'rule_id' }),
    __metadata("design:type", Object)
], NotificationDelivery.prototype, "rule", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], NotificationDelivery.prototype, "rule_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Object)
], NotificationDelivery.prototype, "customer_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], NotificationDelivery.prototype, "contract_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 16 }),
    __metadata("design:type", String)
], NotificationDelivery.prototype, "channel", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 16, default: 'queued' }),
    __metadata("design:type", String)
], NotificationDelivery.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 16, default: 'scheduled' }),
    __metadata("design:type", String)
], NotificationDelivery.prototype, "trigger", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 40 }),
    __metadata("design:type", String)
], NotificationDelivery.prototype, "slot_key", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 190, nullable: true }),
    __metadata("design:type", Object)
], NotificationDelivery.prototype, "recipient", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, nullable: true }),
    __metadata("design:type", Object)
], NotificationDelivery.prototype, "error_message", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], NotificationDelivery.prototype, "whatsapp_message_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Object)
], NotificationDelivery.prototype, "payload", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], NotificationDelivery.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], NotificationDelivery.prototype, "created_at", void 0);
exports.NotificationDelivery = NotificationDelivery = __decorate([
    (0, typeorm_1.Entity)('notification_deliveries'),
    (0, typeorm_1.Index)('idx_notification_deliveries_tenant_created', ['tenant_id', 'created_at']),
    (0, typeorm_1.Index)('idx_notification_deliveries_tenant_status', ['tenant_id', 'status']),
    (0, typeorm_1.Index)('idx_notification_deliveries_contract', ['tenant_id', 'contract_id']),
    (0, typeorm_1.Index)('uq_notification_deliveries_slot', ['rule_id', 'customer_id', 'contract_id', 'channel', 'slot_key'], {
        unique: true,
    })
], NotificationDelivery);
//# sourceMappingURL=notification-delivery.entity.js.map