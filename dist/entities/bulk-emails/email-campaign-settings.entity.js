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
exports.EmailCampaignSettings = void 0;
const typeorm_1 = require("typeorm");
let EmailCampaignSettings = class EmailCampaignSettings {
    tenant_id;
    company_name;
    address;
    color;
    logo_id;
    daily_limit;
    webhook_id;
    webhook_secret;
    webhook_secret_iv;
};
exports.EmailCampaignSettings = EmailCampaignSettings;
__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], EmailCampaignSettings.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 160, default: '' }),
    __metadata("design:type", String)
], EmailCampaignSettings.prototype, "company_name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 300, default: '' }),
    __metadata("design:type", String)
], EmailCampaignSettings.prototype, "address", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 7, default: '#1f2937' }),
    __metadata("design:type", String)
], EmailCampaignSettings.prototype, "color", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36, nullable: true }),
    __metadata("design:type", Object)
], EmailCampaignSettings.prototype, "logo_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 500 }),
    __metadata("design:type", Number)
], EmailCampaignSettings.prototype, "daily_limit", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 60, nullable: true }),
    __metadata("design:type", Object)
], EmailCampaignSettings.prototype, "webhook_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, nullable: true }),
    __metadata("design:type", Object)
], EmailCampaignSettings.prototype, "webhook_secret", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true }),
    __metadata("design:type", Object)
], EmailCampaignSettings.prototype, "webhook_secret_iv", void 0);
exports.EmailCampaignSettings = EmailCampaignSettings = __decorate([
    (0, typeorm_1.Entity)('email_campaign_settings')
], EmailCampaignSettings);
//# sourceMappingURL=email-campaign-settings.entity.js.map