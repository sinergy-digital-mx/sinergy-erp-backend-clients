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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BulkEmailSettingsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const crypto_1 = require("crypto");
const typeorm_2 = require("typeorm");
const s3_service_1 = require("../../../common/services/s3.service");
const email_campaign_image_entity_1 = require("../../../entities/bulk-emails/email-campaign-image.entity");
const email_campaign_settings_entity_1 = require("../../../entities/bulk-emails/email-campaign-settings.entity");
const ai_settings_service_1 = require("../../ai/services/ai-settings.service");
const encryption_service_1 = require("../../mailer-configuration/services/encryption.service");
const bulk_emails_constants_1 = require("../bulk-emails.constants");
const resend_client_service_1 = require("./resend-client.service");
const IMAGE_TYPES = [
    { type: 'image/jpeg', extension: 'jpg', matches: (file) => file.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) },
    { type: 'image/png', extension: 'png', matches: (file) => file.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])) },
    { type: 'image/gif', extension: 'gif', matches: (file) => file.subarray(0, 4).toString('latin1') === 'GIF8' },
];
let BulkEmailSettingsService = class BulkEmailSettingsService {
    settings;
    images;
    s3;
    encryption;
    resend;
    ai;
    constructor(settings, images, s3, encryption, resend, ai) {
        this.settings = settings;
        this.images = images;
        this.s3 = s3;
        this.encryption = encryption;
        this.resend = resend;
        this.ai = ai;
    }
    async find(tenantId) {
        const saved = await this.settings.findOne({ where: { tenant_id: tenantId } });
        if (saved)
            return saved;
        const [organization] = await this.settings.query('SELECT name FROM rbac_tenants WHERE id = ?', [tenantId]);
        return this.settings.create({
            tenant_id: tenantId,
            company_name: organization?.name ?? '',
            address: '',
            color: '#1f2937',
            logo_id: null,
            daily_limit: 500,
            webhook_id: null,
            webhook_secret: null,
            webhook_secret_iv: null,
        });
    }
    async view(tenantId) {
        const [settings, account, ai] = await Promise.all([
            this.find(tenantId),
            this.resend.account(tenantId),
            this.ai.requireActive(tenantId).then(() => true, () => false),
        ]);
        return {
            company_name: settings.company_name,
            address: settings.address,
            color: settings.color,
            logo_id: settings.logo_id,
            logo_url: this.imageUrl(settings.logo_id),
            daily_limit: settings.daily_limit,
            ai,
            tracking: !!settings.webhook_secret,
            tracking_url: this.trackingUrl(tenantId),
            sender: account
                ? { name: account.fromName ?? '', email: account.fromEmail, reply_to: account.replyTo || account.fromEmail }
                : null,
        };
    }
    async save(tenantId, dto) {
        if (dto.logo_id)
            await this.requireImage(tenantId, dto.logo_id);
        const current = await this.find(tenantId);
        await this.settings.save({ ...current, ...{
                company_name: dto.company_name,
                address: dto.address,
                color: dto.color,
                logo_id: dto.logo_id ?? null,
                daily_limit: dto.daily_limit,
            } });
        return this.view(tenantId);
    }
    brand(settings) {
        return {
            company_name: settings.company_name,
            address: settings.address,
            color: settings.color,
            logo_url: this.imageUrl(settings.logo_id),
        };
    }
    async enableTracking(tenantId, manualSecret) {
        const current = await this.find(tenantId);
        if (current.webhook_secret)
            throw new common_1.BadRequestException('El seguimiento ya está activado');
        const created = manualSecret
            ? { id: null, secret: manualSecret }
            : await this.resend.createWebhook(await this.resend.requireAccount(tenantId), this.trackingUrl(tenantId));
        const { encryptedValue, iv } = this.encryption.encryptSecret(created.secret);
        await this.settings.save({ ...current, webhook_id: created.id, webhook_secret: encryptedValue, webhook_secret_iv: iv });
        return this.view(tenantId);
    }
    async disableTracking(tenantId) {
        const current = await this.find(tenantId);
        const account = await this.resend.account(tenantId);
        if (current.webhook_id && account)
            await this.resend.deleteWebhook(account, current.webhook_id);
        await this.settings.save({ ...current, webhook_id: null, webhook_secret: null, webhook_secret_iv: null });
        return this.view(tenantId);
    }
    async trackingSecret(tenantId) {
        const settings = await this.settings.findOne({ where: { tenant_id: tenantId } });
        return settings?.webhook_secret && settings.webhook_secret_iv
            ? this.encryption.decryptSecret(settings.webhook_secret, settings.webhook_secret_iv)
            : null;
    }
    async uploadImage(tenantId, file) {
        const kind = file && IMAGE_TYPES.find((item) => item.matches(file.buffer));
        if (!file || !kind)
            throw new common_1.BadRequestException('Sube una imagen JPG, PNG o GIF');
        const id = (0, crypto_1.randomUUID)();
        const key = await this.s3.uploadEntityFile(tenantId, 'bulk-emails', id, 'image', file.buffer, `image.${kind.extension}`, kind.type);
        await this.images.query('INSERT INTO email_campaign_images (id, tenant_id, s3_key, content_type, created_at) VALUES (?, ?, ?, ?, UTC_TIMESTAMP())', [id, tenantId, key, kind.type]);
        return { id, url: this.imageUrl(id) };
    }
    async requireImage(tenantId, id) {
        if (!(await this.images.countBy({ id, tenant_id: tenantId })))
            throw new common_1.BadRequestException('Esa imagen ya no existe. Súbela otra vez.');
    }
    async requireImages(tenantId, ids) {
        if (!ids.length)
            return;
        if ((await this.images.countBy({ id: (0, typeorm_2.In)(ids), tenant_id: tenantId })) !== ids.length) {
            throw new common_1.BadRequestException('Una de las fotos ya no existe. Súbela otra vez.');
        }
    }
    async readImage(id) {
        const image = await this.images.findOne({ where: { id } });
        if (!image)
            throw new common_1.NotFoundException();
        return { buffer: await this.s3.getFileBuffer(image.s3_key), type: image.content_type };
    }
    imageUrl(id) {
        return id ? `${(0, bulk_emails_constants_1.publicApiBase)()}/images/${id}` : null;
    }
    trackingUrl(tenantId) {
        return `${(0, bulk_emails_constants_1.publicApiBase)()}/events/${tenantId}`;
    }
};
exports.BulkEmailSettingsService = BulkEmailSettingsService;
exports.BulkEmailSettingsService = BulkEmailSettingsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(email_campaign_settings_entity_1.EmailCampaignSettings)),
    __param(1, (0, typeorm_1.InjectRepository)(email_campaign_image_entity_1.EmailCampaignImage)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        s3_service_1.S3Service,
        encryption_service_1.MailerConfigurationEncryptionService,
        resend_client_service_1.ResendClientService,
        ai_settings_service_1.AiSettingsService])
], BulkEmailSettingsService);
//# sourceMappingURL=bulk-email-settings.service.js.map