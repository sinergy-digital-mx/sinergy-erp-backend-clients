import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { In, Repository } from 'typeorm';
import { S3Service } from '../../../common/services/s3.service';
import { EmailCampaignImage } from '../../../entities/bulk-emails/email-campaign-image.entity';
import { EmailCampaignSettings } from '../../../entities/bulk-emails/email-campaign-settings.entity';
import { AiSettingsService } from '../../ai/services/ai-settings.service';
import { MailerConfigurationEncryptionService } from '../../mailer-configuration/services/encryption.service';
import { publicApiBase } from '../bulk-emails.constants';
import type { SaveSettingsDto } from '../dto/bulk-emails.dto';
import type { CampaignBrand } from '../utils/campaign-html.util';
import { ResendClientService } from './resend-client.service';

const IMAGE_TYPES: Array<{ type: string; extension: string; matches: (file: Buffer) => boolean }> = [
  { type: 'image/jpeg', extension: 'jpg', matches: (file) => file.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) },
  { type: 'image/png', extension: 'png', matches: (file) => file.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])) },
  { type: 'image/gif', extension: 'gif', matches: (file) => file.subarray(0, 4).toString('latin1') === 'GIF8' },
];

/** Datos del pie, imágenes y seguimiento de entregas. */
@Injectable()
export class BulkEmailSettingsService {
  constructor(
    @InjectRepository(EmailCampaignSettings) private readonly settings: Repository<EmailCampaignSettings>,
    @InjectRepository(EmailCampaignImage) private readonly images: Repository<EmailCampaignImage>,
    private readonly s3: S3Service,
    private readonly encryption: MailerConfigurationEncryptionService,
    private readonly resend: ResendClientService,
    private readonly ai: AiSettingsService,
  ) {}

  /** Lo guardado, o valores de arranque con el nombre de la organización. */
  async find(tenantId: string): Promise<EmailCampaignSettings> {
    const saved = await this.settings.findOne({ where: { tenant_id: tenantId } });
    if (saved) return saved;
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

  async view(tenantId: string) {
    const [settings, account, ai] = await Promise.all([
      this.find(tenantId),
      this.resend.account(tenantId),
      this.ai.requireActive(tenantId).then(
        () => true,
        () => false,
      ),
    ]);
    return {
      company_name: settings.company_name,
      address: settings.address,
      color: settings.color,
      logo_id: settings.logo_id,
      logo_url: this.imageUrl(settings.logo_id),
      daily_limit: settings.daily_limit,
      /** Tiene llave de IA para diseñar los correos. */
      ai,
      tracking: !!settings.webhook_secret,
      tracking_url: this.trackingUrl(tenantId),
      sender: account
        ? { name: account.fromName ?? '', email: account.fromEmail, reply_to: account.replyTo || account.fromEmail }
        : null,
    };
  }

  async save(tenantId: string, dto: SaveSettingsDto) {
    if (dto.logo_id) await this.requireImage(tenantId, dto.logo_id);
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

  brand(settings: EmailCampaignSettings): CampaignBrand {
    return {
      company_name: settings.company_name,
      address: settings.address,
      color: settings.color,
      logo_url: this.imageUrl(settings.logo_id),
    };
  }

  // ── Seguimiento de entregas ────────────────────────────────────────────

  async enableTracking(tenantId: string, manualSecret?: string) {
    const current = await this.find(tenantId);
    if (current.webhook_secret) throw new BadRequestException('El seguimiento ya está activado');
    const created = manualSecret
      ? { id: null, secret: manualSecret }
      : await this.resend.createWebhook(await this.resend.requireAccount(tenantId), this.trackingUrl(tenantId));
    const { encryptedValue, iv } = this.encryption.encryptSecret(created.secret);
    await this.settings.save({ ...current, webhook_id: created.id, webhook_secret: encryptedValue, webhook_secret_iv: iv });
    return this.view(tenantId);
  }

  async disableTracking(tenantId: string) {
    const current = await this.find(tenantId);
    const account = await this.resend.account(tenantId);
    if (current.webhook_id && account) await this.resend.deleteWebhook(account, current.webhook_id);
    await this.settings.save({ ...current, webhook_id: null, webhook_secret: null, webhook_secret_iv: null });
    return this.view(tenantId);
  }

  async trackingSecret(tenantId: string): Promise<string | null> {
    const settings = await this.settings.findOne({ where: { tenant_id: tenantId } });
    return settings?.webhook_secret && settings.webhook_secret_iv
      ? this.encryption.decryptSecret(settings.webhook_secret, settings.webhook_secret_iv)
      : null;
  }

  // ── Imágenes ───────────────────────────────────────────────────────────

  async uploadImage(tenantId: string, file?: { buffer: Buffer }) {
    const kind = file && IMAGE_TYPES.find((item) => item.matches(file.buffer));
    if (!file || !kind) throw new BadRequestException('Sube una imagen JPG, PNG o GIF');
    const id = randomUUID();
    const key = await this.s3.uploadEntityFile(tenantId, 'bulk-emails', id, 'image', file.buffer, `image.${kind.extension}`, kind.type);
    await this.images.query(
      'INSERT INTO email_campaign_images (id, tenant_id, s3_key, content_type, created_at) VALUES (?, ?, ?, ?, UTC_TIMESTAMP())',
      [id, tenantId, key, kind.type],
    );
    return { id, url: this.imageUrl(id) };
  }

  async requireImage(tenantId: string, id: string): Promise<void> {
    if (!(await this.images.countBy({ id, tenant_id: tenantId }))) throw new BadRequestException('Esa imagen ya no existe. Súbela otra vez.');
  }

  async requireImages(tenantId: string, ids: string[]): Promise<void> {
    if (!ids.length) return;
    if ((await this.images.countBy({ id: In(ids), tenant_id: tenantId })) !== ids.length) {
      throw new BadRequestException('Una de las fotos ya no existe. Súbela otra vez.');
    }
  }

  /** Pública: los correos la piden sin sesión. */
  async readImage(id: string): Promise<{ buffer: Buffer; type: string }> {
    const image = await this.images.findOne({ where: { id } });
    if (!image) throw new NotFoundException();
    return { buffer: await this.s3.getFileBuffer(image.s3_key), type: image.content_type };
  }

  imageUrl(id: string | null | undefined): string | null {
    return id ? `${publicApiBase()}/images/${id}` : null;
  }

  private trackingUrl(tenantId: string): string {
    return `${publicApiBase()}/events/${tenantId}`;
  }
}
