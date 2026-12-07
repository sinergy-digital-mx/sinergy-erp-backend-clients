import { ForbiddenException, HttpException, HttpStatus, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { Lead } from '../../entities/leads/lead.entity';
import { LeadStatus } from '../../entities/leads/lead-status.entity';
import { ActivityStatus, ActivityType, LeadActivity } from '../../entities/leads/lead-activity.entity';
import { SubmitPublicLeadDto } from './dto/submit-public-lead.dto';
import { allowedOriginsFor, findPublicLeadForm, PUBLIC_LEAD_LIMITS } from './public-leads.config';
import { checkSpam, normalizePhone, SlidingWindowLimiter, splitFullName } from './utils/public-lead-guards.util';

export interface PublicLeadContext {
  ip: string;
  origin?: string;
}

@Injectable()
export class PublicLeadsService {
  private readonly logger = new Logger(PublicLeadsService.name);
  private readonly limiter = new SlidingWindowLimiter();

  constructor(
    @InjectRepository(Lead) private readonly leadRepo: Repository<Lead>,
    @InjectRepository(LeadStatus) private readonly statusRepo: Repository<LeadStatus>,
    @InjectRepository(LeadActivity) private readonly activityRepo: Repository<LeadActivity>,
  ) {}

  async submit(dto: SubmitPublicLeadDto, ctx: PublicLeadContext): Promise<{ ok: true }> {
    const form = findPublicLeadForm(dto.form_key);
    if (!form) throw new NotFoundException('Formulario no encontrado');

    // 1) Solo desde los dominios del sitio.
    const allowed = allowedOriginsFor(form);
    const origin = (ctx.origin ?? '').replace(/\/$/, '');
    if (!allowed.length || !allowed.includes(origin)) {
      this.logger.warn(`Origen no permitido para ${form.key}: ${origin || '(sin origen)'} · ${ctx.ip}`);
      throw new ForbiddenException('Origen no permitido');
    }

    // 2) Límite de envíos por IP y por correo.
    const L = PUBLIC_LEAD_LIMITS;
    const email = dto.email.toLowerCase();
    if (
      !this.limiter.hit(`ip10:${ctx.ip}`, L.perIpWindowMs, L.perIpMax) ||
      !this.limiter.hit(`ipday:${ctx.ip}`, 24 * 60 * 60 * 1000, L.perIpDailyMax) ||
      !this.limiter.hit(`mail:${form.key}:${email}`, 24 * 60 * 60 * 1000, L.perEmailDailyMax)
    ) {
      throw new HttpException('Demasiados envíos. Intenta más tarde.', HttpStatus.TOO_MANY_REQUESTS);
    }

    // 3) Bots: se responde ok sin guardar.
    const verdict = checkSpam(dto);
    if (verdict.spam) {
      this.logger.warn(`Envío descartado (${verdict.reason}) · ${form.key} · ${ctx.ip}`);
      return { ok: true };
    }

    // 4) Captcha de Cloudflare Turnstile, si está configurado.
    const secret = process.env[form.turnstileSecretEnv];
    if (secret) {
      const valid = await this.verifyTurnstile(secret, dto.captcha_token, ctx.ip);
      if (!valid) throw new ForbiddenException('No pudimos verificar que eres una persona. Recarga la página e intenta de nuevo.');
    }

    // 5) Guardar: si el mismo correo ya escribió en los últimos 30 días, se agrega al mismo lead.
    const note = this.buildNote(dto);
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    let lead = await this.leadRepo.findOne({
      where: { tenant_id: form.tenantId, email, created_at: MoreThan(since) },
      order: { id: 'DESC' },
    });

    if (!lead) {
      const status = (await this.statusRepo.findOneBy({ code: 'new' })) ?? (await this.statusRepo.findOne({ where: {} }));
      const { name, lastname } = splitFullName(dto.name);
      const phone = normalizePhone(dto.phone);
      lead = await this.leadRepo.save(
        this.leadRepo.create({
          tenant: { id: form.tenantId },
          tenant_id: form.tenantId,
          status: status ?? undefined,
          name,
          lastname,
          email,
          phone: phone.phone,
          phone_code: phone.code,
          phone_country: phone.country,
          source: form.source,
          company_name: dto.company || undefined,
        } as Partial<Lead>),
      );
    }

    await this.activityRepo.save(
      this.activityRepo.create({
        lead_id: lead.id,
        tenant_id: form.tenantId,
        type: ActivityType.NOTE,
        status: ActivityStatus.COMPLETED,
        title: 'Mensaje desde el sitio web',
        description: note,
        activity_date: new Date(),
        outcome: 'web_form',
      } as Partial<LeadActivity>),
    );

    this.logger.log(`Lead del sitio · ${form.key} · lead ${lead.id}`);
    return { ok: true };
  }

  private buildNote(dto: SubmitPublicLeadDto): string {
    const lines = [dto.message];
    if (dto.interest) lines.push(`Interés: ${dto.interest}`);
    if (dto.company) lines.push(`Empresa: ${dto.company}`);
    if (dto.phone) lines.push(`Teléfono: ${dto.phone}`);
    if (dto.page) lines.push(`Página: ${dto.page}`);
    return lines.join('\n');
  }

  private async verifyTurnstile(secret: string, token: string | undefined, ip: string): Promise<boolean> {
    if (!token) return false;
    try {
      const body = new URLSearchParams({ secret, response: token, remoteip: ip });
      const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
      const data = (await res.json()) as { success?: boolean };
      return data.success === true;
    } catch (error) {
      this.logger.error(`Turnstile no respondió: ${(error as Error).message}`);
      return false;
    }
  }
}
