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
exports.BulkEmailEventsService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const typeorm_1 = require("typeorm");
const bulk_emails_constants_1 = require("../bulk-emails.constants");
const COLUMNS = {
    'email.delivered': 'delivered_at',
    'email.opened': 'opened_at',
    'email.clicked': 'clicked_at',
    'email.bounced': 'bounced_at',
    'email.suppressed': 'bounced_at',
    'email.complained': 'complained_at',
};
let BulkEmailEventsService = class BulkEmailEventsService {
    db;
    constructor(db) {
        this.db = db;
    }
    async handle(tenantId, event) {
        const tags = event.data?.tags;
        const id = Array.isArray(tags) ? tags.find((tag) => tag.name === 'recipient')?.value : tags?.recipient;
        if (!id || !event.type)
            return;
        const recipient = await this.recipient(id);
        if (!recipient || recipient.tenant_id !== tenantId)
            return;
        if (event.type === 'email.failed') {
            await this.db.query(`UPDATE email_campaign_recipients SET status = 'failed', error = ? WHERE id = ?`, [
                (event.data?.failed?.reason ?? 'Resend no pudo enviarlo').slice(0, 300),
                id,
            ]);
            return;
        }
        const column = COLUMNS[event.type];
        if (!column)
            return;
        if (event.type === 'email.bounced' && event.data?.bounce?.type && event.data.bounce.type !== 'Permanent')
            return;
        await this.db.query(`UPDATE email_campaign_recipients SET ${column} = COALESCE(${column}, UTC_TIMESTAMP()) WHERE id = ?`, [id]);
        if (column === 'clicked_at' || column === 'opened_at') {
            await this.db.query(`UPDATE email_campaign_recipients SET delivered_at = COALESCE(delivered_at, UTC_TIMESTAMP()),
                opened_at = COALESCE(opened_at, UTC_TIMESTAMP()) WHERE id = ?`, [id]);
        }
        if (column === 'bounced_at')
            await this.suppress(tenantId, [recipient.email], 'bounced', recipient.campaign_id);
        if (column === 'complained_at')
            await this.suppress(tenantId, [recipient.email], 'complained', recipient.campaign_id);
    }
    async unsubscribeInfo(id) {
        const recipient = await this.recipient(id);
        if (!recipient)
            return null;
        const [[suppressed], [settings]] = await Promise.all([
            this.db.query('SELECT reason FROM email_suppressions WHERE tenant_id = ? AND email = ?', [recipient.tenant_id, recipient.email]),
            this.db.query('SELECT company_name, color FROM email_campaign_settings WHERE tenant_id = ?', [recipient.tenant_id]),
        ]);
        return { ...recipient, suppressed: !!suppressed, company: String(settings?.company_name ?? ''), color: String(settings?.color ?? '#1f2937') };
    }
    async unsubscribe(id) {
        const recipient = await this.recipient(id);
        if (!recipient)
            return;
        await this.suppress(recipient.tenant_id, [recipient.email], 'unsubscribed', recipient.campaign_id);
        await this.db.query('UPDATE email_campaign_recipients SET unsubscribed_at = COALESCE(unsubscribed_at, UTC_TIMESTAMP()) WHERE id = ?', [id]);
    }
    async resubscribe(id) {
        const recipient = await this.recipient(id);
        if (!recipient)
            return;
        await this.db.query(`DELETE FROM email_suppressions WHERE tenant_id = ? AND email = ? AND reason = 'unsubscribed'`, [recipient.tenant_id, recipient.email]);
        await this.db.query('UPDATE email_campaign_recipients SET unsubscribed_at = NULL WHERE id = ?', [id]);
    }
    async listSuppressions(tenantId, query) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 50;
        const search = query.search?.trim() ? 'AND s.email LIKE ?' : '';
        const params = search ? [tenantId, `%${query.search.trim().replace(/[\\%_]/g, '\\$&')}%`] : [tenantId];
        const [data, [{ total }]] = await Promise.all([
            this.db.query(`SELECT s.id, s.email, s.reason, s.created_at, c.name AS campaign_name FROM email_suppressions s
         LEFT JOIN email_campaigns c ON c.id = s.campaign_id
         WHERE s.tenant_id = ? ${search} ORDER BY s.created_at DESC, s.id LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]),
            this.db.query(`SELECT COUNT(*) AS total FROM email_suppressions s WHERE s.tenant_id = ? ${search}`, params),
        ]);
        return { data, total: Number(total), page, limit };
    }
    async addSuppressions(tenantId, emails) {
        const valid = [...new Set(emails.map((email) => email.trim().toLowerCase()).filter((email) => bulk_emails_constants_1.EMAIL_PATTERN.test(email)))];
        if (!valid.length)
            throw new common_1.BadRequestException('Escribe al menos un correo válido');
        return { added: await this.suppress(tenantId, valid, 'manual', null) };
    }
    async removeSuppression(tenantId, id) {
        const [row] = await this.db.query('SELECT reason FROM email_suppressions WHERE id = ? AND tenant_id = ?', [id, tenantId]);
        if (!row)
            throw new common_1.NotFoundException('Ya no está en la lista');
        if (row.reason === 'unsubscribed' || row.reason === 'complained') {
            throw new common_1.BadRequestException('Esta persona pidió no recibir correos. Solo ella puede volver a suscribirse.');
        }
        await this.db.query('DELETE FROM email_suppressions WHERE id = ?', [id]);
    }
    async suppress(tenantId, emails, reason, campaignId) {
        const result = await this.db.query(`INSERT INTO email_suppressions (id, tenant_id, email, reason, campaign_id, created_at) VALUES ${emails.map(() => '(?, ?, ?, ?, ?, UTC_TIMESTAMP())').join(', ')}
       ON DUPLICATE KEY UPDATE reason = IF(VALUES(reason) IN ('unsubscribed', 'complained'), VALUES(reason), reason)`, emails.flatMap((email) => [(0, crypto_1.randomUUID)(), tenantId, email, reason, campaignId]));
        return Math.min(emails.length, Number(result.affectedRows));
    }
    async recipient(id) {
        if (!/^[0-9a-f-]{36}$/i.test(id))
            return null;
        const [row] = await this.db.query('SELECT id, tenant_id, campaign_id, email FROM email_campaign_recipients WHERE id = ?', [id]);
        return row ?? null;
    }
};
exports.BulkEmailEventsService = BulkEmailEventsService;
exports.BulkEmailEventsService = BulkEmailEventsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], BulkEmailEventsService);
//# sourceMappingURL=bulk-email-events.service.js.map