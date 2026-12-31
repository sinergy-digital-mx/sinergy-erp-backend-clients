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
var BulkEmailSenderService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.BulkEmailSenderService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const crypto_1 = require("crypto");
const typeorm_1 = require("typeorm");
const bulk_emails_constants_1 = require("../bulk-emails.constants");
const campaign_html_util_1 = require("../utils/campaign-html.util");
const bulk_email_settings_service_1 = require("./bulk-email-settings.service");
const resend_client_service_1 = require("./resend-client.service");
const LOCK = 'bulk-emails-sender';
let BulkEmailSenderService = BulkEmailSenderService_1 = class BulkEmailSenderService {
    db;
    resend;
    settings;
    logger = new common_1.Logger(BulkEmailSenderService_1.name);
    running = false;
    constructor(db, resend, settings) {
        this.db = db;
        this.resend = resend;
        this.settings = settings;
    }
    async scheduled() {
        if (process.env.NODE_ENV !== 'production')
            return;
        await this.tick();
    }
    async tick() {
        if (this.running)
            return;
        this.running = true;
        const runner = this.db.createQueryRunner();
        try {
            await runner.connect();
            const campaigns = await runner.query(`SELECT c.id, c.tenant_id, c.subject, c.preheader, c.content, c.status FROM email_campaigns c
         WHERE (c.status = 'sending' OR (c.status = 'scheduled' AND c.scheduled_at <= UTC_TIMESTAMP()))
           AND (c.resume_at IS NULL OR c.resume_at <= UTC_TIMESTAMP())
           AND EXISTS (SELECT 1 FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id
                       WHERE m.code = 'bulk_emails' AND tm.tenant_id = c.tenant_id AND tm.is_enabled = 1)
         ORDER BY COALESCE(c.scheduled_at, c.started_at) LIMIT 20`);
            if (!campaigns.length)
                return;
            const [lock] = await runner.query('SELECT GET_LOCK(?, 0) AS free', [LOCK]);
            if (Number(lock?.free) !== 1)
                return;
            try {
                for (const campaign of campaigns) {
                    await this.process(campaign).catch((error) => this.logger.error(`Campaña ${campaign.id}: ${error?.message}`));
                }
            }
            finally {
                await runner.query('SELECT RELEASE_LOCK(?)', [LOCK]);
            }
        }
        catch (error) {
            this.logger.error(`Envío de campañas: ${error?.message}`);
        }
        finally {
            this.running = false;
            await runner.release();
        }
    }
    async process(campaign) {
        if (campaign.status === 'scheduled') {
            await this.db.query(`UPDATE email_campaigns SET status = 'sending', started_at = UTC_TIMESTAMP(), resume_at = NULL WHERE id = ? AND status = 'scheduled'`, [campaign.id]);
        }
        const account = await this.resend.account(campaign.tenant_id);
        if (!account)
            return this.stop(campaign.id, 'Falta la cuenta de Resend. Revísala en Configuración › Correo y reanuda.');
        const settings = await this.settings.find(campaign.tenant_id);
        const brand = this.settings.brand(settings);
        for (let round = 0; round < bulk_emails_constants_1.BATCHES_PER_TICK; round++) {
            const [current] = await this.db.query('SELECT status FROM email_campaigns WHERE id = ?', [campaign.id]);
            if (current?.status !== 'sending')
                return;
            if (await this.isHurtingReputation(campaign.id))
                return;
            const batch = await this.nextBatch(campaign, settings.daily_limit);
            if (batch === 'wait')
                return;
            if (!batch) {
                await this.db.query(`UPDATE email_campaigns SET status = 'sent', finished_at = UTC_TIMESTAMP(), notice = NULL, resume_at = NULL WHERE id = ? AND status = 'sending'`, [campaign.id]);
                return;
            }
            const outcome = await this.resend.sendBatch(account, batch.rows.map((row) => this.render(campaign, row, brand)), batch.id);
            if (!(await this.settle(campaign, account, brand, batch, outcome)))
                return;
        }
    }
    async nextBatch(campaign, dailyLimit) {
        await this.db.query(`UPDATE email_campaign_recipients SET status = 'failed', error = 'Resend no confirmó el envío'
       WHERE campaign_id = ? AND status = 'sending' AND batch_at < UTC_TIMESTAMP() - INTERVAL ? HOUR`, [campaign.id, bulk_emails_constants_1.BATCH_RETRY_HOURS]);
        const [open] = await this.db.query(`SELECT batch_id FROM email_campaign_recipients WHERE campaign_id = ? AND status = 'sending' LIMIT 1`, [campaign.id]);
        if (open)
            return { id: open.batch_id, rows: await this.batchRows(campaign.id, open.batch_id) };
        await this.db.query(`UPDATE email_campaign_recipients r JOIN email_suppressions s ON s.tenant_id = r.tenant_id AND s.email = r.email
       SET r.status = 'skipped', r.error = 'Pidió no recibir correos o su correo no existe'
       WHERE r.campaign_id = ? AND r.status = 'pending'`, [campaign.id]);
        const [[{ pending }], [{ used }]] = await Promise.all([
            this.db.query(`SELECT COUNT(*) AS pending FROM email_campaign_recipients WHERE campaign_id = ? AND status = 'pending'`, [campaign.id]),
            this.db.query('SELECT COUNT(*) AS used FROM email_campaign_recipients WHERE tenant_id = ? AND sent_at > UTC_TIMESTAMP() - INTERVAL 24 HOUR', [campaign.tenant_id]),
        ]);
        if (!Number(pending))
            return null;
        const available = dailyLimit - Number(used);
        if (available <= 0) {
            await this.wait(campaign.id, 'UTC_TIMESTAMP() + INTERVAL 30 MINUTE', `Llegó al tope de ${dailyLimit.toLocaleString('es-MX')} correos por día. Sigue sola en cuanto se libere.`);
            return 'wait';
        }
        const id = (0, crypto_1.randomUUID)();
        await this.db.query(`UPDATE email_campaign_recipients SET status = 'sending', batch_id = ?, batch_at = UTC_TIMESTAMP()
       WHERE campaign_id = ? AND status = 'pending' ORDER BY position LIMIT ?`, [id, campaign.id, Math.min(bulk_emails_constants_1.BATCH_SIZE, available)]);
        return { id, rows: await this.batchRows(campaign.id, id) };
    }
    batchRows(campaignId, batchId) {
        return this.db.query(`SELECT id, email, first_name, full_name, company FROM email_campaign_recipients
       WHERE campaign_id = ? AND batch_id = ? AND status = 'sending' ORDER BY position`, [campaignId, batchId]);
    }
    async settle(campaign, account, brand, batch, outcome) {
        switch (outcome.kind) {
            case 'sent':
                await this.markSent(batch.rows.map((row, index) => [row.id, outcome.ids[index] ?? null]));
                await this.db.query('UPDATE email_campaigns SET attempts = 0, notice = NULL WHERE id = ? AND (attempts > 0 OR notice IS NOT NULL) AND status = ?', [campaign.id, 'sending']);
                return true;
            case 'invalid':
                return this.sendOneByOne(campaign, account, brand, batch);
            case 'rate':
                return false;
            case 'quota_day':
                await this.release(batch.id);
                await this.wait(campaign.id, 'UTC_DATE() + INTERVAL 1 DAY + INTERVAL 5 MINUTE', 'Se acabaron los correos de hoy en tu plan de Resend. Sigue sola mañana.');
                return false;
            case 'quota_month':
                await this.release(batch.id);
                await this.stop(campaign.id, 'Se acabaron los correos del mes en tu plan de Resend. Amplía el plan y reanuda.');
                return false;
            case 'auth':
                await this.release(batch.id);
                await this.stop(campaign.id, `Resend no aceptó la cuenta: ${outcome.message}`);
                return false;
            default: {
                await this.db.query('UPDATE email_campaigns SET attempts = attempts + 1 WHERE id = ?', [campaign.id]);
                const [{ attempts }] = await this.db.query('SELECT attempts FROM email_campaigns WHERE id = ?', [campaign.id]);
                if (Number(attempts) >= bulk_emails_constants_1.MAX_ATTEMPTS)
                    await this.stop(campaign.id, `Resend no responde: ${outcome.message}. Reanuda más tarde.`);
                return false;
            }
        }
    }
    async sendOneByOne(campaign, account, brand, batch) {
        for (const row of batch.rows) {
            const outcome = await this.resend.sendOne(account, this.render(campaign, row, brand), `${batch.id}/${row.id}`);
            if (outcome.kind === 'sent')
                await this.markSent([[row.id, outcome.ids[0] ?? null]]);
            else if (outcome.kind === 'invalid' || outcome.kind === 'retry') {
                await this.db.query(`UPDATE email_campaign_recipients SET status = 'failed', error = ? WHERE id = ?`, [outcome.message.slice(0, 300), row.id]);
            }
            else {
                await this.release(batch.id);
                return outcome.kind === 'rate' ? false : this.settle(campaign, account, brand, { ...batch, rows: [] }, outcome);
            }
        }
        return true;
    }
    async markSent(rows) {
        if (!rows.length)
            return;
        await this.db.query(`UPDATE email_campaign_recipients SET status = 'sent', error = NULL, sent_at = UTC_TIMESTAMP(),
              provider_id = CASE id ${rows.map(() => 'WHEN ? THEN ?').join(' ')} END
       WHERE id IN (?)`, [...rows.flat(), rows.map(([id]) => id)]);
    }
    async release(batchId) {
        await this.db.query(`UPDATE email_campaign_recipients SET status = 'pending', batch_id = NULL, batch_at = NULL WHERE batch_id = ? AND status = 'sending'`, [batchId]);
    }
    async stop(id, notice) {
        await this.db.query(`UPDATE email_campaigns SET status = 'paused', resume_at = NULL, notice = ? WHERE id = ? AND status = 'sending'`, [notice.slice(0, 300), id]);
    }
    async wait(id, untilSql, notice) {
        await this.db.query(`UPDATE email_campaigns SET resume_at = ${untilSql}, notice = ? WHERE id = ? AND status = 'sending'`, [notice.slice(0, 300), id]);
    }
    async isHurtingReputation(id) {
        const [row] = await this.db.query(`SELECT COALESCE(SUM(status = 'sent'), 0) AS sent, COUNT(bounced_at) AS bounced, COUNT(complained_at) AS complained
       FROM email_campaign_recipients WHERE campaign_id = ?`, [id]);
        const [sent, bounced, complained] = [Number(row.sent), Number(row.bounced), Number(row.complained)];
        if (sent >= bulk_emails_constants_1.BOUNCE_LIMIT.minSent && bounced / sent >= bulk_emails_constants_1.BOUNCE_LIMIT.rate) {
            await this.stop(id, `${bounced} de ${sent} correos no existen. Se detuvo para que Resend no suspenda tu cuenta: revisa la lista y cancela.`);
            return true;
        }
        if (complained >= bulk_emails_constants_1.COMPLAINT_LIMIT.count && complained / sent >= bulk_emails_constants_1.COMPLAINT_LIMIT.rate) {
            await this.stop(id, `${complained} personas lo marcaron como no deseado. Se detuvo para que Resend no suspenda tu cuenta.`);
            return true;
        }
        return false;
    }
    render(campaign, row, brand) {
        const content = typeof campaign.content === 'string' ? JSON.parse(campaign.content) : campaign.content;
        const unsubscribe_url = `${(0, bulk_emails_constants_1.publicApiBase)()}/baja/${row.id}`;
        const { subject, html } = (0, campaign_html_util_1.renderCampaign)({
            subject: campaign.subject,
            preheader: campaign.preheader,
            content,
            brand,
            person: row,
            image_url: this.settings.imageUrl(content.image_id),
            unsubscribe_url,
        });
        return { to: row.email, subject, html, unsubscribe_url, recipient_id: row.id };
    }
};
exports.BulkEmailSenderService = BulkEmailSenderService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_10_SECONDS),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], BulkEmailSenderService.prototype, "scheduled", null);
exports.BulkEmailSenderService = BulkEmailSenderService = BulkEmailSenderService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        resend_client_service_1.ResendClientService,
        bulk_email_settings_service_1.BulkEmailSettingsService])
], BulkEmailSenderService);
//# sourceMappingURL=bulk-email-sender.service.js.map