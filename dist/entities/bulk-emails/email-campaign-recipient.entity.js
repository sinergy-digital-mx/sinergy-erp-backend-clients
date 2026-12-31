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
exports.EmailCampaignRecipient = void 0;
const typeorm_1 = require("typeorm");
let EmailCampaignRecipient = class EmailCampaignRecipient {
    id;
    tenant_id;
    campaign_id;
    position;
    email;
    first_name;
    full_name;
    company;
    source;
    source_id;
    status;
    batch_id;
    batch_at;
    provider_id;
    error;
    sent_at;
    delivered_at;
    opened_at;
    clicked_at;
    bounced_at;
    complained_at;
    unsubscribed_at;
};
exports.EmailCampaignRecipient = EmailCampaignRecipient;
__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], EmailCampaignRecipient.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], EmailCampaignRecipient.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], EmailCampaignRecipient.prototype, "campaign_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], EmailCampaignRecipient.prototype, "position", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255 }),
    __metadata("design:type", String)
], EmailCampaignRecipient.prototype, "email", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, default: '' }),
    __metadata("design:type", String)
], EmailCampaignRecipient.prototype, "first_name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, default: '' }),
    __metadata("design:type", String)
], EmailCampaignRecipient.prototype, "full_name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, default: '' }),
    __metadata("design:type", String)
], EmailCampaignRecipient.prototype, "company", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 10 }),
    __metadata("design:type", String)
], EmailCampaignRecipient.prototype, "source", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], EmailCampaignRecipient.prototype, "source_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 10, default: 'pending' }),
    __metadata("design:type", String)
], EmailCampaignRecipient.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], EmailCampaignRecipient.prototype, "batch_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], EmailCampaignRecipient.prototype, "batch_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 60, nullable: true }),
    __metadata("design:type", Object)
], EmailCampaignRecipient.prototype, "provider_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 300, nullable: true }),
    __metadata("design:type", Object)
], EmailCampaignRecipient.prototype, "error", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], EmailCampaignRecipient.prototype, "sent_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], EmailCampaignRecipient.prototype, "delivered_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], EmailCampaignRecipient.prototype, "opened_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], EmailCampaignRecipient.prototype, "clicked_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], EmailCampaignRecipient.prototype, "bounced_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], EmailCampaignRecipient.prototype, "complained_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Object)
], EmailCampaignRecipient.prototype, "unsubscribed_at", void 0);
exports.EmailCampaignRecipient = EmailCampaignRecipient = __decorate([
    (0, typeorm_1.Entity)('email_campaign_recipients'),
    (0, typeorm_1.Index)('uq_email_campaign_recipient', ['campaign_id', 'email'], { unique: true }),
    (0, typeorm_1.Index)('idx_email_campaign_recipient_status', ['campaign_id', 'status', 'position']),
    (0, typeorm_1.Index)('idx_email_campaign_recipient_sent', ['tenant_id', 'sent_at'])
], EmailCampaignRecipient);
//# sourceMappingURL=email-campaign-recipient.entity.js.map