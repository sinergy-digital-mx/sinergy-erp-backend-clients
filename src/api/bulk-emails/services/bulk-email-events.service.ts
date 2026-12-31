import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import type { SuppressionReason } from '../../../entities/bulk-emails/email-suppression.entity';
import { EMAIL_PATTERN } from '../bulk-emails.constants';
import type { PageQueryDto } from '../dto/bulk-emails.dto';

const COLUMNS: Record<string, string> = {
  'email.delivered': 'delivered_at',
  'email.opened': 'opened_at',
  'email.clicked': 'clicked_at',
  'email.bounced': 'bounced_at',
  'email.suppressed': 'bounced_at',
  'email.complained': 'complained_at',
};

interface ResendEvent {
  type?: string;
  data?: { tags?: Record<string, string> | Array<{ name: string; value: string }>; bounce?: { type?: string; message?: string }; failed?: { reason?: string } };
}

/** Lo que pasa después de enviar: avisos de Resend y bajas. */
@Injectable()
export class BulkEmailEventsService {
  constructor(private readonly db: DataSource) {}

  async handle(tenantId: string, event: ResendEvent): Promise<void> {
    const tags = event.data?.tags;
    const id = Array.isArray(tags) ? tags.find((tag) => tag.name === 'recipient')?.value : tags?.recipient;
    // La cuenta también manda recibos y facturas: esos no traen la etiqueta.
    if (!id || !event.type) return;
    const recipient = await this.recipient(id);
    if (!recipient || recipient.tenant_id !== tenantId) return;
    if (event.type === 'email.failed') {
      await this.db.query(`UPDATE email_campaign_recipients SET status = 'failed', error = ? WHERE id = ?`, [
        (event.data?.failed?.reason ?? 'Resend no pudo enviarlo').slice(0, 300),
        id,
      ]);
      return;
    }
    const column = COLUMNS[event.type];
    if (!column) return;
    // Rebote temporal (buzón lleno): no se cuenta ni se da de baja.
    if (event.type === 'email.bounced' && event.data?.bounce?.type && event.data.bounce.type !== 'Permanent') return;
    await this.db.query(`UPDATE email_campaign_recipients SET ${column} = COALESCE(${column}, UTC_TIMESTAMP()) WHERE id = ?`, [id]);
    // Abrir o dar clic implica que llegó, aunque el aviso de entrega se pierda.
    if (column === 'clicked_at' || column === 'opened_at') {
      await this.db.query(
        `UPDATE email_campaign_recipients SET delivered_at = COALESCE(delivered_at, UTC_TIMESTAMP()),
                opened_at = COALESCE(opened_at, UTC_TIMESTAMP()) WHERE id = ?`,
        [id],
      );
    }
    if (column === 'bounced_at') await this.suppress(tenantId, [recipient.email], 'bounced', recipient.campaign_id);
    if (column === 'complained_at') await this.suppress(tenantId, [recipient.email], 'complained', recipient.campaign_id);
  }

  // ── Bajas ──────────────────────────────────────────────────────────────

  /** Datos para la página pública de baja. */
  async unsubscribeInfo(id: string) {
    const recipient = await this.recipient(id);
    if (!recipient) return null;
    const [[suppressed], [settings]] = await Promise.all([
      this.db.query('SELECT reason FROM email_suppressions WHERE tenant_id = ? AND email = ?', [recipient.tenant_id, recipient.email]),
      this.db.query('SELECT company_name, color FROM email_campaign_settings WHERE tenant_id = ?', [recipient.tenant_id]),
    ]);
    return { ...recipient, suppressed: !!suppressed, company: String(settings?.company_name ?? ''), color: String(settings?.color ?? '#1f2937') };
  }

  async unsubscribe(id: string): Promise<void> {
    const recipient = await this.recipient(id);
    if (!recipient) return;
    await this.suppress(recipient.tenant_id, [recipient.email], 'unsubscribed', recipient.campaign_id);
    await this.db.query('UPDATE email_campaign_recipients SET unsubscribed_at = COALESCE(unsubscribed_at, UTC_TIMESTAMP()) WHERE id = ?', [id]);
  }

  /** La propia persona se arrepintió en la página de baja. */
  async resubscribe(id: string): Promise<void> {
    const recipient = await this.recipient(id);
    if (!recipient) return;
    await this.db.query(`DELETE FROM email_suppressions WHERE tenant_id = ? AND email = ? AND reason = 'unsubscribed'`, [recipient.tenant_id, recipient.email]);
    await this.db.query('UPDATE email_campaign_recipients SET unsubscribed_at = NULL WHERE id = ?', [id]);
  }

  async listSuppressions(tenantId: string, query: PageQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const search = query.search?.trim() ? 'AND s.email LIKE ?' : '';
    const params = search ? [tenantId, `%${query.search!.trim().replace(/[\\%_]/g, '\\$&')}%`] : [tenantId];
    const [data, [{ total }]] = await Promise.all([
      this.db.query(
        `SELECT s.id, s.email, s.reason, s.created_at, c.name AS campaign_name FROM email_suppressions s
         LEFT JOIN email_campaigns c ON c.id = s.campaign_id
         WHERE s.tenant_id = ? ${search} ORDER BY s.created_at DESC, s.id LIMIT ? OFFSET ?`,
        [...params, limit, (page - 1) * limit],
      ),
      this.db.query(`SELECT COUNT(*) AS total FROM email_suppressions s WHERE s.tenant_id = ? ${search}`, params),
    ]);
    return { data, total: Number(total), page, limit };
  }

  async addSuppressions(tenantId: string, emails: string[]) {
    const valid = [...new Set(emails.map((email) => email.trim().toLowerCase()).filter((email) => EMAIL_PATTERN.test(email)))];
    if (!valid.length) throw new BadRequestException('Escribe al menos un correo válido');
    return { added: await this.suppress(tenantId, valid, 'manual', null) };
  }

  /** Quien se dio de baja o se quejó solo puede volver por su cuenta. */
  async removeSuppression(tenantId: string, id: string): Promise<void> {
    const [row] = await this.db.query('SELECT reason FROM email_suppressions WHERE id = ? AND tenant_id = ?', [id, tenantId]);
    if (!row) throw new NotFoundException('Ya no está en la lista');
    if (row.reason === 'unsubscribed' || row.reason === 'complained') {
      throw new BadRequestException('Esta persona pidió no recibir correos. Solo ella puede volver a suscribirse.');
    }
    await this.db.query('DELETE FROM email_suppressions WHERE id = ?', [id]);
  }

  private async suppress(tenantId: string, emails: string[], reason: SuppressionReason, campaignId: string | null): Promise<number> {
    // Lo que pidió la persona pesa más que un rebote o una captura a mano.
    const result = await this.db.query(
      `INSERT INTO email_suppressions (id, tenant_id, email, reason, campaign_id, created_at) VALUES ${emails.map(() => '(?, ?, ?, ?, ?, UTC_TIMESTAMP())').join(', ')}
       ON DUPLICATE KEY UPDATE reason = IF(VALUES(reason) IN ('unsubscribed', 'complained'), VALUES(reason), reason)`,
      emails.flatMap((email) => [randomUUID(), tenantId, email, reason, campaignId]),
    );
    return Math.min(emails.length, Number(result.affectedRows));
  }

  private async recipient(id: string): Promise<{ id: string; tenant_id: string; campaign_id: string; email: string } | null> {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const [row] = await this.db.query('SELECT id, tenant_id, campaign_id, email FROM email_campaign_recipients WHERE id = ?', [id]);
    return row ?? null;
  }
}
