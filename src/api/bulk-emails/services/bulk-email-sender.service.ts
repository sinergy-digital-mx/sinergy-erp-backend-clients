import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import type { CampaignContent } from '../../../entities/bulk-emails/email-campaign.entity';
import type { ResendConfig } from '../../mailer-configuration/interfaces/vendor-config.interface';
import {
  BATCHES_PER_TICK, BATCH_RETRY_HOURS, BATCH_SIZE, BOUNCE_LIMIT, COMPLAINT_LIMIT, MAX_ATTEMPTS, publicApiBase,
} from '../bulk-emails.constants';
import { CampaignBrand, renderCampaign } from '../utils/campaign-html.util';
import { BulkEmailSettingsService } from './bulk-email-settings.service';
import { OutgoingEmail, ResendClientService, SendOutcome } from './resend-client.service';

interface CampaignRow {
  id: string;
  tenant_id: string;
  subject: string;
  preheader: string;
  content: CampaignContent;
  status: string;
}
interface RecipientRow {
  id: string;
  email: string;
  first_name: string;
  full_name: string;
  company: string;
}
interface Batch {
  id: string;
  rows: RecipientRow[];
}

const LOCK = 'bulk-emails-sender';

/** Envía por lotes lo que está en curso. Un solo proceso a la vez, aunque haya varios servidores. */
@Injectable()
export class BulkEmailSenderService {
  private readonly logger = new Logger(BulkEmailSenderService.name);
  private running = false;

  constructor(
    private readonly db: DataSource,
    private readonly resend: ResendClientService,
    private readonly settings: BulkEmailSettingsService,
  ) {}

  @Cron(CronExpression.EVERY_10_SECONDS)
  async scheduled(): Promise<void> {
    // Las computadoras de desarrollo usan la misma base: solo envía el servidor publicado.
    if (process.env.NODE_ENV !== 'production') return;
    await this.tick();
  }

  async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    const runner = this.db.createQueryRunner();
    try {
      await runner.connect();
      const campaigns: CampaignRow[] = await runner.query(
        `SELECT c.id, c.tenant_id, c.subject, c.preheader, c.content, c.status FROM email_campaigns c
         WHERE (c.status = 'sending' OR (c.status = 'scheduled' AND c.scheduled_at <= UTC_TIMESTAMP()))
           AND (c.resume_at IS NULL OR c.resume_at <= UTC_TIMESTAMP())
           AND EXISTS (SELECT 1 FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id
                       WHERE m.code = 'bulk_emails' AND tm.tenant_id = c.tenant_id AND tm.is_enabled = 1)
         ORDER BY COALESCE(c.scheduled_at, c.started_at) LIMIT 20`,
      );
      if (!campaigns.length) return;
      const [lock] = await runner.query('SELECT GET_LOCK(?, 0) AS free', [LOCK]);
      if (Number(lock?.free) !== 1) return;
      try {
        for (const campaign of campaigns) {
          await this.process(campaign).catch((error) => this.logger.error(`Campaña ${campaign.id}: ${error?.message}`));
        }
      } finally {
        await runner.query('SELECT RELEASE_LOCK(?)', [LOCK]);
      }
    } catch (error) {
      this.logger.error(`Envío de campañas: ${(error as Error)?.message}`);
    } finally {
      this.running = false;
      await runner.release();
    }
  }

  private async process(campaign: CampaignRow): Promise<void> {
    if (campaign.status === 'scheduled') {
      await this.db.query(
        `UPDATE email_campaigns SET status = 'sending', started_at = UTC_TIMESTAMP(), resume_at = NULL WHERE id = ? AND status = 'scheduled'`,
        [campaign.id],
      );
    }
    const account = await this.resend.account(campaign.tenant_id);
    if (!account) return this.stop(campaign.id, 'Falta la cuenta de Resend. Revísala en Configuración › Correo y reanuda.');
    const settings = await this.settings.find(campaign.tenant_id);
    const brand = this.settings.brand(settings);

    for (let round = 0; round < BATCHES_PER_TICK; round++) {
      // Pausar o cancelar surte efecto entre un lote y otro.
      const [current] = await this.db.query('SELECT status FROM email_campaigns WHERE id = ?', [campaign.id]);
      if (current?.status !== 'sending') return;
      if (await this.isHurtingReputation(campaign.id)) return;
      const batch = await this.nextBatch(campaign, settings.daily_limit);
      if (batch === 'wait') return;
      if (!batch) {
        await this.db.query(
          `UPDATE email_campaigns SET status = 'sent', finished_at = UTC_TIMESTAMP(), notice = NULL, resume_at = NULL WHERE id = ? AND status = 'sending'`,
          [campaign.id],
        );
        return;
      }
      const outcome = await this.resend.sendBatch(account, batch.rows.map((row) => this.render(campaign, row, brand)), batch.id);
      if (!(await this.settle(campaign, account, brand, batch, outcome))) return;
    }
  }

  /** Lote pendiente de confirmar, o uno nuevo dentro del tope de 24 horas. */
  private async nextBatch(campaign: CampaignRow, dailyLimit: number): Promise<Batch | 'wait' | null> {
    await this.db.query(
      `UPDATE email_campaign_recipients SET status = 'failed', error = 'Resend no confirmó el envío'
       WHERE campaign_id = ? AND status = 'sending' AND batch_at < UTC_TIMESTAMP() - INTERVAL ? HOUR`,
      [campaign.id, BATCH_RETRY_HOURS],
    );
    const [open] = await this.db.query(
      `SELECT batch_id FROM email_campaign_recipients WHERE campaign_id = ? AND status = 'sending' LIMIT 1`,
      [campaign.id],
    );
    if (open) return { id: open.batch_id, rows: await this.batchRows(campaign.id, open.batch_id) };

    // Quien se dio de baja después de programar ya no lo recibe.
    await this.db.query(
      `UPDATE email_campaign_recipients r JOIN email_suppressions s ON s.tenant_id = r.tenant_id AND s.email = r.email
       SET r.status = 'skipped', r.error = 'Pidió no recibir correos o su correo no existe'
       WHERE r.campaign_id = ? AND r.status = 'pending'`,
      [campaign.id],
    );
    const [[{ pending }], [{ used }]] = await Promise.all([
      this.db.query(`SELECT COUNT(*) AS pending FROM email_campaign_recipients WHERE campaign_id = ? AND status = 'pending'`, [campaign.id]),
      this.db.query(
        'SELECT COUNT(*) AS used FROM email_campaign_recipients WHERE tenant_id = ? AND sent_at > UTC_TIMESTAMP() - INTERVAL 24 HOUR',
        [campaign.tenant_id],
      ),
    ]);
    if (!Number(pending)) return null;
    const available = dailyLimit - Number(used);
    if (available <= 0) {
      await this.wait(campaign.id, 'UTC_TIMESTAMP() + INTERVAL 30 MINUTE', `Llegó al tope de ${dailyLimit.toLocaleString('es-MX')} correos por día. Sigue sola en cuanto se libere.`);
      return 'wait';
    }
    const id = randomUUID();
    await this.db.query(
      `UPDATE email_campaign_recipients SET status = 'sending', batch_id = ?, batch_at = UTC_TIMESTAMP()
       WHERE campaign_id = ? AND status = 'pending' ORDER BY position LIMIT ?`,
      [id, campaign.id, Math.min(BATCH_SIZE, available)],
    );
    return { id, rows: await this.batchRows(campaign.id, id) };
  }

  private batchRows(campaignId: string, batchId: string): Promise<RecipientRow[]> {
    return this.db.query(
      `SELECT id, email, first_name, full_name, company FROM email_campaign_recipients
       WHERE campaign_id = ? AND batch_id = ? AND status = 'sending' ORDER BY position`,
      [campaignId, batchId],
    );
  }

  /** Guarda lo que pasó con el lote. false = no seguir en esta vuelta. */
  private async settle(campaign: CampaignRow, account: ResendConfig, brand: CampaignBrand, batch: Batch, outcome: SendOutcome): Promise<boolean> {
    switch (outcome.kind) {
      case 'sent':
        await this.markSent(batch.rows.map((row, index) => [row.id, outcome.ids[index] ?? null]));
        await this.db.query('UPDATE email_campaigns SET attempts = 0, notice = NULL WHERE id = ? AND (attempts > 0 OR notice IS NOT NULL) AND status = ?', [campaign.id, 'sending']);
        return true;
      case 'invalid':
        // Una dirección o dato malo tumba el lote completo: se manda uno por uno para apartar solo ese.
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
        // Sin respuesta clara: el mismo lote se repite con la misma llave y Resend no lo duplica.
        await this.db.query('UPDATE email_campaigns SET attempts = attempts + 1 WHERE id = ?', [campaign.id]);
        const [{ attempts }] = await this.db.query('SELECT attempts FROM email_campaigns WHERE id = ?', [campaign.id]);
        if (Number(attempts) >= MAX_ATTEMPTS) await this.stop(campaign.id, `Resend no responde: ${outcome.message}. Reanuda más tarde.`);
        return false;
      }
    }
  }

  private async sendOneByOne(campaign: CampaignRow, account: ResendConfig, brand: CampaignBrand, batch: Batch): Promise<boolean> {
    for (const row of batch.rows) {
      const outcome = await this.resend.sendOne(account, this.render(campaign, row, brand), `${batch.id}/${row.id}`);
      if (outcome.kind === 'sent') await this.markSent([[row.id, outcome.ids[0] ?? null]]);
      else if (outcome.kind === 'invalid' || outcome.kind === 'retry') {
        // En «retry» no se sabe si salió: se da por fallido antes que arriesgar un duplicado.
        await this.db.query(`UPDATE email_campaign_recipients SET status = 'failed', error = ? WHERE id = ?`, [outcome.message.slice(0, 300), row.id]);
      } else {
        await this.release(batch.id);
        return outcome.kind === 'rate' ? false : this.settle(campaign, account, brand, { ...batch, rows: [] }, outcome);
      }
    }
    return true;
  }

  private async markSent(rows: Array<[string, string | null]>): Promise<void> {
    if (!rows.length) return;
    // Un solo UPDATE: si el proceso muere a la mitad, no queda medio lote por reenviar.
    await this.db.query(
      `UPDATE email_campaign_recipients SET status = 'sent', error = NULL, sent_at = UTC_TIMESTAMP(),
              provider_id = CASE id ${rows.map(() => 'WHEN ? THEN ?').join(' ')} END
       WHERE id IN (?)`,
      [...rows.flat(), rows.map(([id]) => id)],
    );
  }

  private async release(batchId: string): Promise<void> {
    await this.db.query(`UPDATE email_campaign_recipients SET status = 'pending', batch_id = NULL, batch_at = NULL WHERE batch_id = ? AND status = 'sending'`, [batchId]);
  }

  private async stop(id: string, notice: string): Promise<void> {
    await this.db.query(`UPDATE email_campaigns SET status = 'paused', resume_at = NULL, notice = ? WHERE id = ? AND status = 'sending'`, [notice.slice(0, 300), id]);
  }

  private async wait(id: string, untilSql: string, notice: string): Promise<void> {
    await this.db.query(`UPDATE email_campaigns SET resume_at = ${untilSql}, notice = ? WHERE id = ? AND status = 'sending'`, [notice.slice(0, 300), id]);
  }

  /** Muchos rebotes o quejas harían que Resend suspenda la cuenta, y con ella los recibos y facturas. */
  private async isHurtingReputation(id: string): Promise<boolean> {
    const [row] = await this.db.query(
      `SELECT COALESCE(SUM(status = 'sent'), 0) AS sent, COUNT(bounced_at) AS bounced, COUNT(complained_at) AS complained
       FROM email_campaign_recipients WHERE campaign_id = ?`,
      [id],
    );
    const [sent, bounced, complained] = [Number(row.sent), Number(row.bounced), Number(row.complained)];
    if (sent >= BOUNCE_LIMIT.minSent && bounced / sent >= BOUNCE_LIMIT.rate) {
      await this.stop(id, `${bounced} de ${sent} correos no existen. Se detuvo para que Resend no suspenda tu cuenta: revisa la lista y cancela.`);
      return true;
    }
    if (complained >= COMPLAINT_LIMIT.count && complained / sent >= COMPLAINT_LIMIT.rate) {
      await this.stop(id, `${complained} personas lo marcaron como no deseado. Se detuvo para que Resend no suspenda tu cuenta.`);
      return true;
    }
    return false;
  }

  private render(campaign: CampaignRow, row: RecipientRow, brand: CampaignBrand): OutgoingEmail {
    const content = typeof campaign.content === 'string' ? (JSON.parse(campaign.content) as CampaignContent) : campaign.content;
    const unsubscribe_url = `${publicApiBase()}/baja/${row.id}`;
    const { subject, html } = renderCampaign({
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
}
