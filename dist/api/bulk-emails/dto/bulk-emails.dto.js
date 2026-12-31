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
exports.TrackingDto = exports.SaveSettingsDto = exports.AddSuppressionDto = exports.PageQueryDto = exports.LaunchDto = exports.TestEmailDto = exports.DesignTurnDto = exports.DesignHistoryDto = exports.PreviewDto = exports.SaveCampaignDto = exports.ContentDto = exports.AudienceDto = exports.ExtraRecipientDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const SCOPES = ['none', 'all', 'groups'];
const trim = ({ value }) => (typeof value === 'string' ? value.trim() : value);
class ExtraRecipientDto {
    email;
    name;
}
exports.ExtraRecipientDto = ExtraRecipientDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(255),
    __metadata("design:type", String)
], ExtraRecipientDto.prototype, "email", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], ExtraRecipientDto.prototype, "name", void 0);
class AudienceDto {
    customers;
    customer_groups;
    leads;
    lead_groups;
    extra;
}
exports.AudienceDto = AudienceDto;
__decorate([
    (0, class_validator_1.IsIn)(SCOPES),
    __metadata("design:type", String)
], AudienceDto.prototype, "customers", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(200),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], AudienceDto.prototype, "customer_groups", void 0);
__decorate([
    (0, class_validator_1.IsIn)(SCOPES),
    __metadata("design:type", String)
], AudienceDto.prototype, "leads", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(200),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], AudienceDto.prototype, "lead_groups", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(1000),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => ExtraRecipientDto),
    __metadata("design:type", Array)
], AudienceDto.prototype, "extra", void 0);
class ContentDto {
    mode;
    design;
    title;
    body;
    image_id;
    button_text;
    button_url;
    html;
}
exports.ContentDto = ContentDto;
__decorate([
    (0, class_validator_1.IsIn)(['design', 'simple', 'html']),
    __metadata("design:type", String)
], ContentDto.prototype, "mode", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], ContentDto.prototype, "design", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], ContentDto.prototype, "title", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(20_000),
    __metadata("design:type", String)
], ContentDto.prototype, "body", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", Object)
], ContentDto.prototype, "image_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(60),
    __metadata("design:type", String)
], ContentDto.prototype, "button_text", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], ContentDto.prototype, "button_url", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(60_000),
    __metadata("design:type", String)
], ContentDto.prototype, "html", void 0);
class SaveCampaignDto {
    name;
    subject;
    preheader;
    content;
    audience;
}
exports.SaveCampaignDto = SaveCampaignDto;
__decorate([
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Ponle un nombre a la campaña' }),
    (0, class_validator_1.MaxLength)(150),
    __metadata("design:type", String)
], SaveCampaignDto.prototype, "name", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], SaveCampaignDto.prototype, "subject", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], SaveCampaignDto.prototype, "preheader", void 0);
__decorate([
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => ContentDto),
    __metadata("design:type", ContentDto)
], SaveCampaignDto.prototype, "content", void 0);
__decorate([
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => AudienceDto),
    __metadata("design:type", AudienceDto)
], SaveCampaignDto.prototype, "audience", void 0);
class PreviewDto {
    subject;
    preheader;
    content;
}
exports.PreviewDto = PreviewDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], PreviewDto.prototype, "subject", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], PreviewDto.prototype, "preheader", void 0);
__decorate([
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => ContentDto),
    __metadata("design:type", ContentDto)
], PreviewDto.prototype, "content", void 0);
class DesignHistoryDto {
    role;
    text;
}
exports.DesignHistoryDto = DesignHistoryDto;
__decorate([
    (0, class_validator_1.IsIn)(['user', 'assistant']),
    __metadata("design:type", String)
], DesignHistoryDto.prototype, "role", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(4000),
    __metadata("design:type", String)
], DesignHistoryDto.prototype, "text", void 0);
class DesignTurnDto {
    message;
    history;
    name;
    subject;
    preheader;
    design;
    images;
    attached;
}
exports.DesignTurnDto = DesignTurnDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(4000),
    __metadata("design:type", String)
], DesignTurnDto.prototype, "message", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(40),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => DesignHistoryDto),
    __metadata("design:type", Array)
], DesignTurnDto.prototype, "history", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(150),
    __metadata("design:type", String)
], DesignTurnDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], DesignTurnDto.prototype, "subject", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], DesignTurnDto.prototype, "preheader", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], DesignTurnDto.prototype, "design", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(40),
    (0, class_validator_1.IsUUID)(undefined, { each: true }),
    __metadata("design:type", Array)
], DesignTurnDto.prototype, "images", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(4),
    (0, class_validator_1.IsUUID)(undefined, { each: true }),
    __metadata("design:type", Array)
], DesignTurnDto.prototype, "attached", void 0);
class TestEmailDto {
    email;
}
exports.TestEmailDto = TestEmailDto;
__decorate([
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(255),
    __metadata("design:type", String)
], TestEmailDto.prototype, "email", void 0);
class LaunchDto {
    expected;
    consent;
    scheduled_at;
}
exports.LaunchDto = LaunchDto;
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], LaunchDto.prototype, "expected", void 0);
__decorate([
    (0, class_validator_1.IsBoolean)(),
    (0, class_validator_1.Equals)(true, { message: 'Confirma que estas personas aceptaron recibir correos' }),
    __metadata("design:type", Boolean)
], LaunchDto.prototype, "consent", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsISO8601)(),
    __metadata("design:type", Object)
], LaunchDto.prototype, "scheduled_at", void 0);
class PageQueryDto {
    page;
    limit;
    search;
    status;
}
exports.PageQueryDto = PageQueryDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], PageQueryDto.prototype, "page", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], PageQueryDto.prototype, "limit", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], PageQueryDto.prototype, "search", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(20),
    __metadata("design:type", String)
], PageQueryDto.prototype, "status", void 0);
class AddSuppressionDto {
    emails;
}
exports.AddSuppressionDto = AddSuppressionDto;
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(1000),
    (0, class_validator_1.IsString)({ each: true }),
    (0, class_validator_1.MaxLength)(255, { each: true }),
    __metadata("design:type", Array)
], AddSuppressionDto.prototype, "emails", void 0);
class SaveSettingsDto {
    company_name;
    address;
    color;
    logo_id;
    daily_limit;
}
exports.SaveSettingsDto = SaveSettingsDto;
__decorate([
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Escribe el nombre de la empresa' }),
    (0, class_validator_1.MaxLength)(160),
    __metadata("design:type", String)
], SaveSettingsDto.prototype, "company_name", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Escribe la dirección de la empresa' }),
    (0, class_validator_1.MaxLength)(300),
    __metadata("design:type", String)
], SaveSettingsDto.prototype, "address", void 0);
__decorate([
    (0, class_validator_1.Matches)(/^#[0-9a-fA-F]{6}$/, { message: 'Color inválido' }),
    __metadata("design:type", String)
], SaveSettingsDto.prototype, "color", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", Object)
], SaveSettingsDto.prototype, "logo_id", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(50_000),
    __metadata("design:type", Number)
], SaveSettingsDto.prototype, "daily_limit", void 0);
class TrackingDto {
    secret;
}
exports.TrackingDto = TrackingDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^whsec_[A-Za-z0-9+/=]+$/, { message: 'La clave empieza con whsec_' }),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], TrackingDto.prototype, "secret", void 0);
//# sourceMappingURL=bulk-emails.dto.js.map