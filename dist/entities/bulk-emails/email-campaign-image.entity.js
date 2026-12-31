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
exports.EmailCampaignImage = void 0;
const typeorm_1 = require("typeorm");
let EmailCampaignImage = class EmailCampaignImage {
    id;
    tenant_id;
    s3_key;
    content_type;
    created_at;
};
exports.EmailCampaignImage = EmailCampaignImage;
__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], EmailCampaignImage.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], EmailCampaignImage.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500 }),
    __metadata("design:type", String)
], EmailCampaignImage.prototype, "s3_key", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 40 }),
    __metadata("design:type", String)
], EmailCampaignImage.prototype, "content_type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime' }),
    __metadata("design:type", String)
], EmailCampaignImage.prototype, "created_at", void 0);
exports.EmailCampaignImage = EmailCampaignImage = __decorate([
    (0, typeorm_1.Entity)('email_campaign_images'),
    (0, typeorm_1.Index)('idx_email_campaign_image_tenant', ['tenant_id'])
], EmailCampaignImage);
//# sourceMappingURL=email-campaign-image.entity.js.map