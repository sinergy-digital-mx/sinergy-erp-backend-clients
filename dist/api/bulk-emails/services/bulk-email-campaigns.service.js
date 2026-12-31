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
exports.BulkEmailCampaignsService = exports.COUNTS_SQL = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const crypto_1 = require("crypto");
const typeorm_2 = require("typeorm");
const email_campaign_entity_1 = require("../../../entities/bulk-emails/email-campaign.entity");
const bulk_emails_constants_1 = require("../bulk-emails.constants");
const campaign_design_util_1 = require("../utils/campaign-design.util");
const campaign_html_util_1 = require("../utils/campaign-html.util");
const email_markup_util_1 = require("../utils/email-markup.util");
const bulk_email_audience_service_1 = require("./bulk-email-audience.service");
const bulk_email_settings_service_1 = require("./bulk-email-settings.service");
const resend_client_service_1 = require("./resend-client.service");
exports.COUNTS_SQL = `
  COUNT(*) AS total,
  COALESCE(SUM(r.status IN ('pending', 'sending')), 0) AS pending,
  COALESCE(SUM(r.status = 'sent'), 0) AS sent,
  COALESCE(SUM(r.status = 'failed'), 0) AS failed,
  COALESCE(SUM(r.status = 'skipped'), 0) AS skipped,
  COUNT(r.delivered_at) AS delivered, COUNT(r.opened_at) AS opened, COUNT(r.clicked_at) AS clicked,
  COUNT(r.bounced_at) AS bounced, COUNT(r.complained_at) AS complained, COUNT(r.unsubscribed_at) AS unsubscribed`;
const COUNT_KEYS = ['total', 'pending', 'sent', 'failed', 'skipped', 'delivered', 'opened', 'clicked', 'bounced', 'complained', 'unsubscribed'];
const toCounts = (row) => Object.fromEntries(COUNT_KEYS.map((key) => [key, Number(row?.[key] ?? 0)]));
const RECIPIENT_FILTERS = {
    pending: `r.status IN ('pending', 'sending')`,
    sent: `r.status = 'sent'`,
    delivered: 'r.delivered_at IS NOT NULL',
    opened: 'r.opened_at IS NOT NULL',
    clicked: 'r.clicked_at IS NOT NULL',
    problem: `(r.status = 'failed' OR r.bounced_at IS NOT NULL OR r.complained_at IS NOT NULL)`,
    unsubscribed: 'r.unsubscribed_at IS NOT NULL',
    skipped: `r.status = 'skipped'`,
};
const CAMPAIGN_FILTERS = {
    draft: ['draft'],
    scheduled: ['scheduled'],
    active: ['sending', 'paused'],
    sent: ['sent', 'cancelled'],
};
const SAMPLE_PERSON = { first_name: 'María', full_name: 'María López', company: 'Empresa de ejemplo' };
const like = (value) => `%${value.replace(/[\\%_]/g, '\\$&')}%`;
let BulkEmailCampaignsService = class BulkEmailCampaignsService {
    campaigns;
    db;
    audience;
    settings;
    resend;
    constructor(campaigns, db, audience, settings, resend) {
        this.campaigns = campaigns;
        this.db = db;
        this.audience = audience;
        this.settings = settings;
        this.resend = resend;
    }
    async list(tenantId, query) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 50;
        const statuses = CAMPAIGN_FILTERS[query.status ?? ''];
        const where = ['c.tenant_id = ?'];
        const params = [tenantId];
        if (statuses) {
            where.push('c.status IN (?)');
            params.push(statuses);
        }
        if (query.search?.trim()) {
            where.push('(c.name LIKE ? OR c.subject LIKE ?)');
            params.push(like(query.search.trim()), like(query.search.trim()));
        }
        const filter = where.join(' AND ');
        const [rows, [{ total }], stats, [recent]] = await Promise.all([
            this.db.query(`SELECT c.id, c.name, c.subject, c.status, c.scheduled_at, c.started_at, c.finished_at, c.notice, c.created_at, c.updated_at,
                TRIM(CONCAT_WS(' ', u.first_name, u.last_name)) AS created_by_name
         FROM email_campaigns c LEFT JOIN users u ON u.id = c.created_by
         WHERE ${filter} ORDER BY COALESCE(c.started_at, c.scheduled_at, c.updated_at) DESC, c.id LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]),
            this.db.query(`SELECT COUNT(*) AS total FROM email_campaigns c WHERE ${filter}`, params),
            this.db.query('SELECT status, COUNT(*) AS count FROM email_campaigns WHERE tenant_id = ? GROUP BY status', [tenantId]),
            this.db.query(`SELECT ${exports.COUNTS_SQL} FROM email_campaign_recipients r
         WHERE r.tenant_id = ? AND r.sent_at >= UTC_TIMESTAMP() - INTERVAL 30 DAY`, [tenantId]),
        ]);
        const counts = rows.length
            ? (await this.db.query(`SELECT r.campaign_id, ${exports.COUNTS_SQL} FROM email_campaign_recipients r WHERE r.campaign_id IN (?) GROUP BY r.campaign_id`, [rows.map((row) => row.id)]))
            : [];
        const byCampaign = new Map(counts.map((row) => [row.campaign_id, toCounts(row)]));
        return {
            data: rows.map((row) => ({ ...row, counts: byCampaign.get(row.id) ?? toCounts() })),
            total: Number(total),
            page,
            limit,
            stats: Object.fromEntries(Object.entries(CAMPAIGN_FILTERS).map(([key, group]) => [
                key,
                stats.filter((row) => group.includes(row.status)).reduce((sum, row) => sum + Number(row.count), 0),
            ])),
            recent: toCounts(recent),
        };
    }
    async detail(tenantId, id) {
        const campaign = await this.require(tenantId, id);
        const [[counts], settings, [dates]] = await Promise.all([
            this.db.query(`SELECT ${exports.COUNTS_SQL} FROM email_campaign_recipients r WHERE r.campaign_id = ?`, [id]),
            this.settings.find(tenantId),
            this.db.query('SELECT scheduled_at, started_at, finished_at, resume_at, created_at, updated_at FROM email_campaigns WHERE id = ?', [id]),
        ]);
        const { tenant_id: _tenant, consent_by: _consent, consent_at: _consentAt, attempts: _attempts, ...rest } = campaign;
        return {
            ...rest,
            ...dates,
            content: {
                ...campaign.content,
                image_url: this.settings.imageUrl(campaign.content.image_id),
                image_urls: Object.fromEntries((0, campaign_design_util_1.designImageIds)(campaign.content.design).map((image) => [image, this.settings.imageUrl(image)])),
            },
            counts: toCounts(counts),
            tracking: !!settings.webhook_secret,
        };
    }
    async recipients(tenantId, id, query) {
        await this.require(tenantId, id);
        const page = query.page ?? 1;
        const limit = query.limit ?? 50;
        const where = ['r.campaign_id = ?'];
        const params = [id];
        const filter = RECIPIENT_FILTERS[query.status ?? ''];
        if (filter)
            where.push(filter);
        if (query.search?.trim()) {
            where.push('(r.email LIKE ? OR r.full_name LIKE ?)');
            params.push(like(query.search.trim()), like(query.search.trim()));
        }
        const [data, [{ total }]] = await Promise.all([
            this.db.query(`SELECT r.id, r.email, r.full_name, r.source, r.source_id, r.status, r.error, r.sent_at, r.delivered_at, r.opened_at,
                r.clicked_at, r.bounced_at, r.complained_at, r.unsubscribed_at
         FROM email_campaign_recipients r WHERE ${where.join(' AND ')} ORDER BY r.position LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]),
            this.db.query(`SELECT COUNT(*) AS total FROM email_campaign_recipients r WHERE ${where.join(' AND ')}`, params),
        ]);
        return { data, total: Number(total), page, limit };
    }
    async save(tenantId, userId, dto, id) {
        if (dto.content.image_id)
            await this.settings.requireImage(tenantId, dto.content.image_id);
        const content = { ...dto.content };
        if (content.mode === 'design') {
            content.design = (0, campaign_design_util_1.normalizeDesign)(content.design);
            await this.settings.requireImages(tenantId, (0, campaign_design_util_1.designImageIds)(content.design));
        }
        const values = { name: dto.name, subject: dto.subject, preheader: dto.preheader, content, audience: { ...dto.audience } };
        if (!id) {
            const created = await this.campaigns.save(this.campaigns.create({ ...values, tenant_id: tenantId, created_by: userId, status: 'draft' }));
            return this.detail(tenantId, created.id);
        }
        const campaign = await this.require(tenantId, id);
        if (campaign.status !== 'draft')
            throw new common_1.ConflictException('Solo se puede editar un borrador');
        const result = await this.db.query(`UPDATE email_campaigns SET name = ?, subject = ?, preheader = ?, content = ?, audience = ? WHERE id = ? AND status = 'draft'`, [values.name, values.subject, values.preheader, JSON.stringify(values.content), JSON.stringify(values.audience), id]);
        if (!result.affectedRows)
            throw new common_1.ConflictException('Esta campaña ya se envió');
        return this.detail(tenantId, id);
    }
    async duplicate(tenantId, userId, id) {
        const source = await this.require(tenantId, id);
        const created = await this.campaigns.save(this.campaigns.create({
            tenant_id: tenantId,
            created_by: userId,
            status: 'draft',
            name: `${source.name} (copia)`.slice(0, 150),
            subject: source.subject,
            preheader: source.preheader,
            content: source.content,
            audience: source.audience,
        }));
        return { id: created.id };
    }
    async remove(tenantId, id) {
        await this.require(tenantId, id);
        const result = await this.db.query(`DELETE FROM email_campaigns WHERE id = ? AND tenant_id = ? AND status = 'draft'`, [id, tenantId]);
        if (!result.affectedRows)
            throw new common_1.ConflictException('Solo se puede eliminar un borrador');
    }
    async countAudience(tenantId, audience) {
        return (await this.audience.resolve(tenantId, audience)).summary;
    }
    async preview(tenantId, dto, editable = true) {
        const settings = await this.settings.find(tenantId);
        const rendered = (0, campaign_html_util_1.renderCampaign)({
            subject: dto.subject,
            preheader: dto.preheader,
            content: dto.content,
            brand: this.settings.brand(settings),
            person: SAMPLE_PERSON,
            image_url: (id) => this.settings.imageUrl(id),
            unsubscribe_url: `${(0, bulk_emails_constants_1.publicApiBase)()}/baja/prueba`,
            editable,
        });
        return { ...rendered, gap: dto.content.mode === 'design' ? (0, campaign_design_util_1.designGap)((0, campaign_design_util_1.normalizeDesign)(dto.content.design)) : '' };
    }
    async sendTest(tenantId, id, email) {
        const to = email.trim().toLowerCase();
        if (!bulk_emails_constants_1.EMAIL_PATTERN.test(to))
            throw new common_1.BadRequestException('Escribe un correo válido');
        const campaign = await this.require(tenantId, id);
        this.assertComplete(campaign);
        const account = await this.resend.requireAccount(tenantId);
        const rendered = await this.preview(tenantId, campaign, false);
        const outcome = await this.resend.sendOne(account, { to, subject: `[Prueba] ${rendered.subject}`, html: rendered.html, unsubscribe_url: `${(0, bulk_emails_constants_1.publicApiBase)()}/baja/prueba` }, (0, crypto_1.randomUUID)());
        if (outcome.kind !== 'sent')
            throw new common_1.BadRequestException(`Resend no aceptó la prueba: ${outcome.message}`);
        return { email: to };
    }
    async launch(tenantId, userId, id, dto) {
        const campaign = await this.require(tenantId, id);
        if (campaign.status !== 'draft')
            throw new common_1.ConflictException('Esta campaña ya se envió');
        this.assertComplete(campaign);
        await this.resend.requireAccount(tenantId);
        const settings = await this.settings.find(tenantId);
        if (!settings.company_name.trim() || !settings.address.trim()) {
            throw new common_1.BadRequestException('Falta la dirección de la empresa: va al pie de todos los correos. Agrégala en Configuración.');
        }
        const scheduled = dto.scheduled_at ? new Date(dto.scheduled_at) : null;
        if (scheduled && scheduled.getTime() < Date.now() + 60_000)
            throw new common_1.BadRequestException('Elige una hora futura');
        const { members, summary } = await this.audience.resolve(tenantId, campaign.audience);
        if (!members.length)
            throw new common_1.BadRequestException('Nadie de la lista tiene un correo disponible');
        if (members.length > bulk_emails_constants_1.MAX_RECIPIENTS) {
            throw new common_1.BadRequestException(`Son ${members.length.toLocaleString('es-MX')} correos y el máximo por campaña es ${bulk_emails_constants_1.MAX_RECIPIENTS.toLocaleString('es-MX')}`);
        }
        if (members.length !== dto.expected) {
            throw new common_1.ConflictException({ message: `La lista cambió: ahora son ${members.length}. Revisa y confirma otra vez.`, summary });
        }
        await this.db.transaction(async (tx) => {
            const result = await tx.query(`UPDATE email_campaigns SET status = ?, scheduled_at = ?, started_at = IF(? = 'sending', UTC_TIMESTAMP(), NULL),
                resume_at = NULL, notice = NULL, attempts = 0, consent_by = ?, consent_at = UTC_TIMESTAMP()
         WHERE id = ? AND status = 'draft'`, [
                scheduled ? 'scheduled' : 'sending',
                scheduled ? scheduled.toISOString().slice(0, 19).replace('T', ' ') : null,
                scheduled ? 'scheduled' : 'sending',
                userId,
                id,
            ]);
            if (!result.affectedRows)
                throw new common_1.ConflictException('Esta campaña ya se envió');
            for (let start = 0; start < members.length; start += 500) {
                await tx.query(`INSERT INTO email_campaign_recipients
             (id, tenant_id, campaign_id, position, email, first_name, full_name, company, source, source_id) VALUES ?`, [
                    members
                        .slice(start, start + 500)
                        .map((member, index) => [
                        (0, crypto_1.randomUUID)(), tenantId, id, start + index, member.email, member.first_name, member.full_name, member.company, member.source, member.source_id,
                    ]),
                ]);
            }
        });
        return this.detail(tenantId, id);
    }
    async pause(tenantId, id) {
        return this.move(tenantId, id, ['sending'], `status = 'paused', resume_at = NULL, notice = 'La detuviste tú'`, 'Esta campaña no se está enviando');
    }
    async resume(tenantId, id) {
        return this.move(tenantId, id, ['paused'], `status = 'sending', resume_at = NULL, notice = NULL, attempts = 0`, 'Esta campaña no está detenida');
    }
    async cancel(tenantId, id) {
        const campaign = await this.require(tenantId, id);
        if (campaign.status === 'scheduled') {
            return this.db.transaction(async (tx) => {
                const result = await tx.query(`UPDATE email_campaigns SET status = 'draft', scheduled_at = NULL, consent_by = NULL, consent_at = NULL WHERE id = ? AND status = 'scheduled'`, [id]);
                if (!result.affectedRows)
                    throw new common_1.ConflictException('Ya empezó a enviarse');
                await tx.query('DELETE FROM email_campaign_recipients WHERE campaign_id = ?', [id]);
                return { status: 'draft' };
            });
        }
        await this.move(tenantId, id, ['sending', 'paused'], `status = 'cancelled', finished_at = UTC_TIMESTAMP(), resume_at = NULL, notice = NULL`, 'Esta campaña ya terminó');
        await this.db.query(`UPDATE email_campaign_recipients SET status = 'skipped', error = 'Campaña cancelada' WHERE campaign_id = ? AND status = 'pending'`, [id]);
        return { status: 'cancelled' };
    }
    async move(tenantId, id, from, set, message) {
        await this.require(tenantId, id);
        const result = await this.db.query(`UPDATE email_campaigns SET ${set} WHERE id = ? AND status IN (?)`, [id, from]);
        if (!result.affectedRows)
            throw new common_1.ConflictException(message);
        return this.detail(tenantId, id);
    }
    async require(tenantId, id) {
        const campaign = await this.campaigns.findOne({ where: { id, tenant_id: tenantId } });
        if (!campaign)
            throw new common_1.NotFoundException('No se encontró la campaña');
        return campaign;
    }
    assertComplete({ subject, content }) {
        if (!subject.trim())
            throw new common_1.BadRequestException('Falta el asunto');
        if (content.mode === 'design') {
            const gap = (0, campaign_design_util_1.designGap)((0, campaign_design_util_1.normalizeDesign)(content.design));
            if (gap)
                throw new common_1.BadRequestException(gap);
            return;
        }
        if (content.mode === 'html' ? !content.html?.trim() : !content.body?.trim())
            throw new common_1.BadRequestException('Falta el mensaje');
        if (content.mode === 'simple' && !!content.button_text?.trim() !== !!content.button_url?.trim()) {
            throw new common_1.BadRequestException('El botón necesita texto y liga');
        }
        if (content.mode === 'simple' && content.button_url?.trim() && !(0, email_markup_util_1.isSafeLink)(content.button_url)) {
            throw new common_1.BadRequestException('La liga del botón debe empezar con https://');
        }
    }
};
exports.BulkEmailCampaignsService = BulkEmailCampaignsService;
exports.BulkEmailCampaignsService = BulkEmailCampaignsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(email_campaign_entity_1.EmailCampaign)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.DataSource,
        bulk_email_audience_service_1.BulkEmailAudienceService,
        bulk_email_settings_service_1.BulkEmailSettingsService,
        resend_client_service_1.ResendClientService])
], BulkEmailCampaignsService);
//# sourceMappingURL=bulk-email-campaigns.service.js.map