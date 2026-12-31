import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { DataSource, Repository } from 'typeorm';
import { EmailCampaign, CampaignStatus } from '../../../entities/bulk-emails/email-campaign.entity';
import { EMAIL_PATTERN, MAX_RECIPIENTS, publicApiBase } from '../bulk-emails.constants';
import type { AudienceDto, LaunchDto, PageQueryDto, PreviewDto, SaveCampaignDto } from '../dto/bulk-emails.dto';
import { designGap, designImageIds, normalizeDesign } from '../utils/campaign-design.util';
import { renderCampaign } from '../utils/campaign-html.util';
import { isSafeLink } from '../utils/email-markup.util';
import { BulkEmailAudienceService } from './bulk-email-audience.service';
import { BulkEmailSettingsService } from './bulk-email-settings.service';
import { ResendClientService } from './resend-client.service';

export const COUNTS_SQL = `
  COUNT(*) AS total,
  COALESCE(SUM(r.status IN ('pending', 'sending')), 0) AS pending,
  COALESCE(SUM(r.status = 'sent'), 0) AS sent,
  COALESCE(SUM(r.status = 'failed'), 0) AS failed,
  COALESCE(SUM(r.status = 'skipped'), 0) AS skipped,
  COUNT(r.delivered_at) AS delivered, COUNT(r.opened_at) AS opened, COUNT(r.clicked_at) AS clicked,
  COUNT(r.bounced_at) AS bounced, COUNT(r.complained_at) AS complained, COUNT(r.unsubscribed_at) AS unsubscribed`;

const COUNT_KEYS = ['total', 'pending', 'sent', 'failed', 'skipped', 'delivered', 'opened', 'clicked', 'bounced', 'complained', 'unsubscribed'] as const;
export type CampaignCounts = Record<(typeof COUNT_KEYS)[number], number>;
const toCounts = (row?: Record<string, unknown>) =>
  Object.fromEntries(COUNT_KEYS.map((key) => [key, Number(row?.[key] ?? 0)])) as CampaignCounts;

/** Filtros de la lista de destinatarios. */
const RECIPIENT_FILTERS: Record<string, string> = {
  pending: `r.status IN ('pending', 'sending')`,
  sent: `r.status = 'sent'`,
  delivered: 'r.delivered_at IS NOT NULL',
  opened: 'r.opened_at IS NOT NULL',
  clicked: 'r.clicked_at IS NOT NULL',
  problem: `(r.status = 'failed' OR r.bounced_at IS NOT NULL OR r.complained_at IS NOT NULL)`,
  unsubscribed: 'r.unsubscribed_at IS NOT NULL',
  skipped: `r.status = 'skipped'`,
};
const CAMPAIGN_FILTERS: Record<string, CampaignStatus[]> = {
  draft: ['draft'],
  scheduled: ['scheduled'],
  active: ['sending', 'paused'],
  sent: ['sent', 'cancelled'],
};
const SAMPLE_PERSON = { first_name: 'María', full_name: 'María López', company: 'Empresa de ejemplo' };
const like = (value: string) => `%${value.replace(/[\\%_]/g, '\\$&')}%`;

@Injectable()
export class BulkEmailCampaignsService {
  constructor(
    @InjectRepository(EmailCampaign) private readonly campaigns: Repository<EmailCampaign>,
    private readonly db: DataSource,
    private readonly audience: BulkEmailAudienceService,
    private readonly settings: BulkEmailSettingsService,
    private readonly resend: ResendClientService,
  ) {}

  async list(tenantId: string, query: PageQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const statuses = CAMPAIGN_FILTERS[query.status ?? ''];
    const where = ['c.tenant_id = ?'];
    const params: unknown[] = [tenantId];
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
      this.db.query(
        `SELECT c.id, c.name, c.subject, c.status, c.scheduled_at, c.started_at, c.finished_at, c.notice, c.created_at, c.updated_at,
                TRIM(CONCAT_WS(' ', u.first_name, u.last_name)) AS created_by_name
         FROM email_campaigns c LEFT JOIN users u ON u.id = c.created_by
         WHERE ${filter} ORDER BY COALESCE(c.started_at, c.scheduled_at, c.updated_at) DESC, c.id LIMIT ? OFFSET ?`,
        [...params, limit, (page - 1) * limit],
      ) as Promise<Array<Record<string, any>>>,
      this.db.query(`SELECT COUNT(*) AS total FROM email_campaigns c WHERE ${filter}`, params),
      this.db.query('SELECT status, COUNT(*) AS count FROM email_campaigns WHERE tenant_id = ? GROUP BY status', [tenantId]) as Promise<
        Array<{ status: CampaignStatus; count: string }>
      >,
      this.db.query(
        `SELECT ${COUNTS_SQL} FROM email_campaign_recipients r
         WHERE r.tenant_id = ? AND r.sent_at >= UTC_TIMESTAMP() - INTERVAL 30 DAY`,
        [tenantId],
      ),
    ]);
    const counts = rows.length
      ? ((await this.db.query(
          `SELECT r.campaign_id, ${COUNTS_SQL} FROM email_campaign_recipients r WHERE r.campaign_id IN (?) GROUP BY r.campaign_id`,
          [rows.map((row) => row.id)],
        )) as Array<Record<string, string>>)
      : [];
    const byCampaign = new Map(counts.map((row) => [row.campaign_id, toCounts(row)]));
    return {
      data: rows.map((row) => ({ ...row, counts: byCampaign.get(row.id) ?? toCounts() })),
      total: Number(total),
      page,
      limit,
      stats: Object.fromEntries(
        Object.entries(CAMPAIGN_FILTERS).map(([key, group]) => [
          key,
          stats.filter((row) => group.includes(row.status)).reduce((sum, row) => sum + Number(row.count), 0),
        ]),
      ),
      recent: toCounts(recent),
    };
  }

  async detail(tenantId: string, id: string) {
    const campaign = await this.require(tenantId, id);
    const [[counts], settings, [dates]] = await Promise.all([
      this.db.query(`SELECT ${COUNTS_SQL} FROM email_campaign_recipients r WHERE r.campaign_id = ?`, [id]),
      this.settings.find(tenantId),
      // Directo de la base: TypeORM leería estas fechas UTC en la zona del servidor.
      this.db.query('SELECT scheduled_at, started_at, finished_at, resume_at, created_at, updated_at FROM email_campaigns WHERE id = ?', [id]),
    ]);
    const { tenant_id: _tenant, consent_by: _consent, consent_at: _consentAt, attempts: _attempts, ...rest } = campaign;
    return {
      ...rest,
      ...dates,
      content: {
        ...campaign.content,
        image_url: this.settings.imageUrl(campaign.content.image_id),
        image_urls: Object.fromEntries(designImageIds(campaign.content.design).map((image) => [image, this.settings.imageUrl(image)])),
      },
      counts: toCounts(counts),
      tracking: !!settings.webhook_secret,
    };
  }

  async recipients(tenantId: string, id: string, query: PageQueryDto) {
    await this.require(tenantId, id);
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const where = ['r.campaign_id = ?'];
    const params: unknown[] = [id];
    const filter = RECIPIENT_FILTERS[query.status ?? ''];
    if (filter) where.push(filter);
    if (query.search?.trim()) {
      where.push('(r.email LIKE ? OR r.full_name LIKE ?)');
      params.push(like(query.search.trim()), like(query.search.trim()));
    }
    const [data, [{ total }]] = await Promise.all([
      this.db.query(
        `SELECT r.id, r.email, r.full_name, r.source, r.source_id, r.status, r.error, r.sent_at, r.delivered_at, r.opened_at,
                r.clicked_at, r.bounced_at, r.complained_at, r.unsubscribed_at
         FROM email_campaign_recipients r WHERE ${where.join(' AND ')} ORDER BY r.position LIMIT ? OFFSET ?`,
        [...params, limit, (page - 1) * limit],
      ),
      this.db.query(`SELECT COUNT(*) AS total FROM email_campaign_recipients r WHERE ${where.join(' AND ')}`, params),
    ]);
    return { data, total: Number(total), page, limit };
  }

  async save(tenantId: string, userId: string, dto: SaveCampaignDto, id?: string) {
    if (dto.content.image_id) await this.settings.requireImage(tenantId, dto.content.image_id);
    const content = { ...dto.content };
    if (content.mode === 'design') {
      content.design = normalizeDesign(content.design);
      await this.settings.requireImages(tenantId, designImageIds(content.design));
    }
    const values = { name: dto.name, subject: dto.subject, preheader: dto.preheader, content, audience: { ...dto.audience } };
    if (!id) {
      const created = await this.campaigns.save(this.campaigns.create({ ...values, tenant_id: tenantId, created_by: userId, status: 'draft' }));
      return this.detail(tenantId, created.id);
    }
    const campaign = await this.require(tenantId, id);
    if (campaign.status !== 'draft') throw new ConflictException('Solo se puede editar un borrador');
    // El estado va en la condición: si alguien la envió mientras tanto, no se toca.
    const result = await this.db.query(
      `UPDATE email_campaigns SET name = ?, subject = ?, preheader = ?, content = ?, audience = ? WHERE id = ? AND status = 'draft'`,
      [values.name, values.subject, values.preheader, JSON.stringify(values.content), JSON.stringify(values.audience), id],
    );
    if (!result.affectedRows) throw new ConflictException('Esta campaña ya se envió');
    return this.detail(tenantId, id);
  }

  async duplicate(tenantId: string, userId: string, id: string) {
    const source = await this.require(tenantId, id);
    const created = await this.campaigns.save(
      this.campaigns.create({
        tenant_id: tenantId,
        created_by: userId,
        status: 'draft',
        name: `${source.name} (copia)`.slice(0, 150),
        subject: source.subject,
        preheader: source.preheader,
        content: source.content,
        audience: source.audience,
      }),
    );
    return { id: created.id };
  }

  async remove(tenantId: string, id: string): Promise<void> {
    await this.require(tenantId, id);
    const result = await this.db.query(`DELETE FROM email_campaigns WHERE id = ? AND tenant_id = ? AND status = 'draft'`, [id, tenantId]);
    if (!result.affectedRows) throw new ConflictException('Solo se puede eliminar un borrador');
  }

  async countAudience(tenantId: string, audience: AudienceDto) {
    return (await this.audience.resolve(tenantId, audience)).summary;
  }

  /** Correo con datos de ejemplo. `gap` dice lo primero que falta en el diseño. */
  async preview(tenantId: string, dto: PreviewDto, editable = true) {
    const settings = await this.settings.find(tenantId);
    const rendered = renderCampaign({
      subject: dto.subject,
      preheader: dto.preheader,
      content: dto.content,
      brand: this.settings.brand(settings),
      person: SAMPLE_PERSON,
      image_url: (id) => this.settings.imageUrl(id),
      unsubscribe_url: `${publicApiBase()}/baja/prueba`,
      editable,
    });
    return { ...rendered, gap: dto.content.mode === 'design' ? designGap(normalizeDesign(dto.content.design)) : '' };
  }

  async sendTest(tenantId: string, id: string, email: string) {
    const to = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(to)) throw new BadRequestException('Escribe un correo válido');
    const campaign = await this.require(tenantId, id);
    this.assertComplete(campaign);
    const account = await this.resend.requireAccount(tenantId);
    const rendered = await this.preview(tenantId, campaign, false);
    const outcome = await this.resend.sendOne(
      account,
      { to, subject: `[Prueba] ${rendered.subject}`, html: rendered.html, unsubscribe_url: `${publicApiBase()}/baja/prueba` },
      randomUUID(),
    );
    if (outcome.kind !== 'sent') throw new BadRequestException(`Resend no aceptó la prueba: ${outcome.message}`);
    return { email: to };
  }

  /** Congela la lista y deja la campaña enviándose o programada. El envío lo hace BulkEmailSenderService. */
  async launch(tenantId: string, userId: string, id: string, dto: LaunchDto) {
    const campaign = await this.require(tenantId, id);
    if (campaign.status !== 'draft') throw new ConflictException('Esta campaña ya se envió');
    this.assertComplete(campaign);
    await this.resend.requireAccount(tenantId);
    const settings = await this.settings.find(tenantId);
    if (!settings.company_name.trim() || !settings.address.trim()) {
      throw new BadRequestException('Falta la dirección de la empresa: va al pie de todos los correos. Agrégala en Configuración.');
    }
    const scheduled = dto.scheduled_at ? new Date(dto.scheduled_at) : null;
    if (scheduled && scheduled.getTime() < Date.now() + 60_000) throw new BadRequestException('Elige una hora futura');

    const { members, summary } = await this.audience.resolve(tenantId, campaign.audience);
    if (!members.length) throw new BadRequestException('Nadie de la lista tiene un correo disponible');
    if (members.length > MAX_RECIPIENTS) {
      throw new BadRequestException(`Son ${members.length.toLocaleString('es-MX')} correos y el máximo por campaña es ${MAX_RECIPIENTS.toLocaleString('es-MX')}`);
    }
    if (members.length !== dto.expected) {
      throw new ConflictException({ message: `La lista cambió: ahora son ${members.length}. Revisa y confirma otra vez.`, summary });
    }
    await this.db.transaction(async (tx) => {
      const result = await tx.query(
        `UPDATE email_campaigns SET status = ?, scheduled_at = ?, started_at = IF(? = 'sending', UTC_TIMESTAMP(), NULL),
                resume_at = NULL, notice = NULL, attempts = 0, consent_by = ?, consent_at = UTC_TIMESTAMP()
         WHERE id = ? AND status = 'draft'`,
        [
          scheduled ? 'scheduled' : 'sending',
          scheduled ? scheduled.toISOString().slice(0, 19).replace('T', ' ') : null,
          scheduled ? 'scheduled' : 'sending',
          userId,
          id,
        ],
      );
      if (!result.affectedRows) throw new ConflictException('Esta campaña ya se envió');
      for (let start = 0; start < members.length; start += 500) {
        await tx.query(
          `INSERT INTO email_campaign_recipients
             (id, tenant_id, campaign_id, position, email, first_name, full_name, company, source, source_id) VALUES ?`,
          [
            members
              .slice(start, start + 500)
              .map((member, index) => [
                randomUUID(), tenantId, id, start + index, member.email, member.first_name, member.full_name, member.company, member.source, member.source_id,
              ]),
          ],
        );
      }
    });
    return this.detail(tenantId, id);
  }

  async pause(tenantId: string, id: string) {
    return this.move(tenantId, id, ['sending'], `status = 'paused', resume_at = NULL, notice = 'La detuviste tú'`, 'Esta campaña no se está enviando');
  }

  async resume(tenantId: string, id: string) {
    return this.move(tenantId, id, ['paused'], `status = 'sending', resume_at = NULL, notice = NULL, attempts = 0`, 'Esta campaña no está detenida');
  }

  /** Programada: vuelve a borrador. Enviándose: los que faltan ya no se mandan. */
  async cancel(tenantId: string, id: string) {
    const campaign = await this.require(tenantId, id);
    if (campaign.status === 'scheduled') {
      return this.db.transaction(async (tx) => {
        const result = await tx.query(
          `UPDATE email_campaigns SET status = 'draft', scheduled_at = NULL, consent_by = NULL, consent_at = NULL WHERE id = ? AND status = 'scheduled'`,
          [id],
        );
        if (!result.affectedRows) throw new ConflictException('Ya empezó a enviarse');
        await tx.query('DELETE FROM email_campaign_recipients WHERE campaign_id = ?', [id]);
        return { status: 'draft' };
      });
    }
    await this.move(tenantId, id, ['sending', 'paused'], `status = 'cancelled', finished_at = UTC_TIMESTAMP(), resume_at = NULL, notice = NULL`, 'Esta campaña ya terminó');
    await this.db.query(`UPDATE email_campaign_recipients SET status = 'skipped', error = 'Campaña cancelada' WHERE campaign_id = ? AND status = 'pending'`, [id]);
    return { status: 'cancelled' };
  }

  private async move(tenantId: string, id: string, from: CampaignStatus[], set: string, message: string) {
    await this.require(tenantId, id);
    const result = await this.db.query(`UPDATE email_campaigns SET ${set} WHERE id = ? AND status IN (?)`, [id, from]);
    if (!result.affectedRows) throw new ConflictException(message);
    return this.detail(tenantId, id);
  }

  private async require(tenantId: string, id: string): Promise<EmailCampaign> {
    const campaign = await this.campaigns.findOne({ where: { id, tenant_id: tenantId } });
    if (!campaign) throw new NotFoundException('No se encontró la campaña');
    return campaign;
  }

  private assertComplete({ subject, content }: EmailCampaign): void {
    if (!subject.trim()) throw new BadRequestException('Falta el asunto');
    if (content.mode === 'design') {
      const gap = designGap(normalizeDesign(content.design));
      if (gap) throw new BadRequestException(gap);
      return;
    }
    if (content.mode === 'html' ? !content.html?.trim() : !content.body?.trim()) throw new BadRequestException('Falta el mensaje');
    if (content.mode === 'simple' && !!content.button_text?.trim() !== !!content.button_url?.trim()) {
      throw new BadRequestException('El botón necesita texto y liga');
    }
    if (content.mode === 'simple' && content.button_url?.trim() && !isSafeLink(content.button_url)) {
      throw new BadRequestException('La liga del botón debe empezar con https://');
    }
  }
}
