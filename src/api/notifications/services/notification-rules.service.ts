import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Contract } from '../../../entities/contracts/contract.entity';
import { NotificationDelivery } from '../../../entities/notifications/notification-delivery.entity';
import { NotificationRule } from '../../../entities/notifications/notification-rule.entity';
import {
  CreateNotificationRuleDto,
  PreviewPaymentReminderDto,
  QueryNotificationDeliveriesDto,
  SendContractPaymentReminderDto,
  UpdateNotificationRuleDto,
} from '../dto/notification.dto';
import {
  DEFAULT_NOTIFICATION_TIMEZONE,
  NotificationChannel,
  PaymentReminderConfig,
  PaymentReminderKind,
} from '../notifications.constants';
import {
  isRepeatAllowed,
  latestDueSlot,
  localDateKey,
  localToday,
  manualSlotKey,
  normalizeSendTimes,
  resolveTimeZone,
  scheduleSummary,
  shouldRunSlot,
} from '../utils/notification-schedule.util';
import {
  buildPaymentReminderCaption,
  DEFAULT_PAYMENT_REMINDER_TEMPLATE,
  formatReminderMoney,
  normalizeReminderConfig,
  PAYMENT_REMINDER_TEMPLATE_VARIABLES,
  PaymentReminderGroup,
} from '../utils/payment-reminder.util';
import { renderPaymentReminderImage } from '../utils/payment-reminder-image.util';
import {
  PaymentReminderService,
  ReminderBranding,
  ReminderChannelResult,
  repeatKey,
} from './payment-reminder.service';

export interface SendSummary {
  customers: number;
  contracts: number;
  sent: number;
  queued: number;
  failed: number;
  skipped: number;
  duplicate: number;
}

@Injectable()
export class NotificationRulesService {
  private readonly logger = new Logger(NotificationRulesService.name);

  constructor(
    @InjectRepository(NotificationRule)
    private readonly ruleRepo: Repository<NotificationRule>,
    @InjectRepository(NotificationDelivery)
    private readonly deliveryRepo: Repository<NotificationDelivery>,
    @InjectRepository(Contract)
    private readonly contractRepo: Repository<Contract>,
    private readonly reminders: PaymentReminderService,
  ) {}

  // ---------- Reglas ----------

  defaults() {
    return {
      types: [{ value: 'payment_reminder', label: 'Recordatorio de pago' }],
      timezone: DEFAULT_NOTIFICATION_TIMEZONE,
      recommended_send_times: { 1: normalizeSendTimes(1), 2: normalizeSendTimes(2) },
      config: normalizeReminderConfig(null),
      message_template: DEFAULT_PAYMENT_REMINDER_TEMPLATE,
      template_variables: PAYMENT_REMINDER_TEMPLATE_VARIABLES,
    };
  }

  async list(tenantId: string) {
    const rows = await this.ruleRepo.find({ where: { tenant_id: tenantId }, order: { created_at: 'DESC' } });
    return { data: rows.map((row) => this.toView(row)) };
  }

  async findOne(tenantId: string, id: string) {
    return this.toView(await this.requireRule(tenantId, id));
  }

  async create(tenantId: string, userId: string, dto: CreateNotificationRuleDto) {
    const timesPerDay = dto.times_per_day === 2 ? 2 : 1;
    const timezone = resolveTimeZone(dto.timezone);
    const sendTimes = normalizeSendTimes(timesPerDay, dto.send_times);
    const enabled = !!dto.enabled;
    const rule = this.ruleRepo.create({
      tenant_id: tenantId,
      type: dto.type || 'payment_reminder',
      name: dto.name.trim(),
      description: dto.description?.trim() || null,
      channels: [...new Set(dto.channels)],
      enabled,
      times_per_day: timesPerDay,
      send_times: sendTimes,
      timezone,
      config: normalizeReminderConfig(dto.config as Partial<PaymentReminderConfig>) as unknown as Record<string, any>,
      message_template: this.cleanTemplate(dto.message_template),
      // Un horario de hoy que ya pasó no se manda de golpe al crear/activar: empieza en el siguiente.
      last_slot_key: enabled ? latestDueSlot(sendTimes, new Date(), timezone) : null,
      created_by: userId,
    });
    return this.toView(await this.ruleRepo.save(rule));
  }

  async update(tenantId: string, id: string, dto: UpdateNotificationRuleDto) {
    const rule = await this.requireRule(tenantId, id);
    const wasEnabled = !!rule.enabled;
    const previousTimes = JSON.stringify(rule.send_times);
    if (dto.name !== undefined) rule.name = dto.name.trim();
    if (dto.description !== undefined) rule.description = dto.description?.trim() || null;
    if (dto.channels !== undefined) rule.channels = [...new Set(dto.channels)];
    if (dto.enabled !== undefined) rule.enabled = !!dto.enabled;
    if (dto.timezone !== undefined) rule.timezone = resolveTimeZone(dto.timezone);
    if (dto.times_per_day !== undefined || dto.send_times !== undefined) {
      rule.times_per_day = (dto.times_per_day ?? rule.times_per_day) === 2 ? 2 : 1;
      rule.send_times = normalizeSendTimes(rule.times_per_day, dto.send_times ?? rule.send_times);
    }
    if (dto.config !== undefined) {
      rule.config = normalizeReminderConfig({
        ...(rule.config ?? {}),
        ...dto.config,
      } as Partial<PaymentReminderConfig>) as unknown as Record<string, any>;
    }
    if (dto.message_template !== undefined) rule.message_template = this.cleanTemplate(dto.message_template);
    const timesChanged = previousTimes !== JSON.stringify(rule.send_times);
    if (rule.enabled && (!wasEnabled || timesChanged)) {
      const due = latestDueSlot(rule.send_times, new Date(), rule.timezone);
      if (due && (!rule.last_slot_key || due > rule.last_slot_key)) rule.last_slot_key = due;
    }
    return this.toView(await this.ruleRepo.save(rule));
  }

  async remove(tenantId: string, id: string) {
    const rule = await this.requireRule(tenantId, id);
    await this.ruleRepo.remove(rule);
    return { ok: true };
  }

  // ---------- Vista previa ----------

  async previewRule(tenantId: string, id: string, includeImage = false) {
    const rule = await this.requireRule(tenantId, id);
    return this.preview(tenantId, {
      config: normalizeReminderConfig(rule.config as Partial<PaymentReminderConfig>),
      message_template: rule.message_template,
      timezone: rule.timezone,
      include_image: includeImage,
    });
  }

  async previewDraft(tenantId: string, dto: PreviewPaymentReminderDto) {
    return this.preview(tenantId, {
      config: normalizeReminderConfig(dto.config as Partial<PaymentReminderConfig>),
      message_template: this.cleanTemplate(dto.message_template),
      timezone: resolveTimeZone(dto.timezone),
      include_image: !!dto.include_image,
    });
  }

  /** Quién recibiría el recordatorio hoy (sin enviar nada). */
  private async preview(
    tenantId: string,
    input: { config: PaymentReminderConfig; message_template: string | null; timezone: string; include_image: boolean },
  ) {
    const today = localToday(new Date(), input.timezone);
    const groups = await this.reminders.findGroups(tenantId, input.config, today);
    const customers = new Set(groups.map((group) => group.customer_id));
    const totals = new Map<string, { currency: string; total: number; interest: number }>();
    for (const group of groups) {
      const entry = totals.get(group.currency) ?? { currency: group.currency, total: 0, interest: 0 };
      entry.total = Math.round((entry.total + group.total_due) * 100) / 100;
      entry.interest = Math.round((entry.interest + group.interest_total) * 100) / 100;
      totals.set(group.currency, entry);
    }
    const sampleGroup = groups[0] ?? this.exampleGroup();
    let sampleImage: string | null = null;
    if (input.include_image) {
      const branding: ReminderBranding = await this.reminders
        .branding(tenantId, sampleGroup)
        .catch(() => ({ organization_name: '', organization_rfc: '', logo_data: '' }));
      const png = renderPaymentReminderImage(this.reminders.imageInput(sampleGroup, branding));
      sampleImage = png ? `data:image/png;base64,${png.toString('base64')}` : null;
    }
    return {
      date: localDateKey(new Date(), input.timezone),
      customers: customers.size,
      contracts: groups.length,
      installments: groups.reduce((sum, group) => sum + group.items.length, 0),
      without_phone: groups.filter((group) => !group.phone).length,
      without_email: groups.filter((group) => !group.email).length,
      totals: [...totals.values()].map((entry) => ({
        ...entry,
        total_label: formatReminderMoney(entry.total, entry.currency),
        interest_label: formatReminderMoney(entry.interest, entry.currency),
      })),
      sample: {
        is_example: !groups.length,
        customer_name: sampleGroup.customer_name,
        contract_number: sampleGroup.contract_number,
        caption: buildPaymentReminderCaption(sampleGroup, input.message_template),
        image: sampleImage,
      },
      recipients: groups.slice(0, 100).map((group) => this.groupView(group)),
    };
  }

  // ---------- Envíos ----------

  /** "Enviar ahora a todos los vencidos" (manual, ignora el horario y la repetición). */
  async sendNow(tenantId: string, userId: string, id: string): Promise<SendSummary> {
    const rule = await this.requireRule(tenantId, id);
    const config = normalizeReminderConfig(rule.config as Partial<PaymentReminderConfig>);
    const groups = await this.reminders.findGroups(tenantId, config, localToday(new Date(), rule.timezone));
    return this.sendGroups(tenantId, rule, groups, {
      userId,
      trigger: 'manual',
      slotKey: manualSlotKey(new Date(), rule.timezone),
    });
  }

  /**
   * Corrida programada de una regla (la llama el scheduler). Reclama el horario con
   * un UPDATE condicional: si otra instancia ya lo tomó, no hace nada.
   */
  async runScheduled(rule: NotificationRule, now: Date = new Date()): Promise<SendSummary | null> {
    const timezone = resolveTimeZone(rule.timezone);
    const slot = latestDueSlot(rule.send_times ?? [], now, timezone);
    if (!shouldRunSlot(slot, rule.last_slot_key)) return null;
    const claim = await this.ruleRepo
      .createQueryBuilder()
      .update(NotificationRule)
      .set({ last_slot_key: slot, last_run_at: () => 'CURRENT_TIMESTAMP' })
      .where('id = :id', { id: rule.id })
      .andWhere('enabled = 1')
      .andWhere('(last_slot_key IS NULL OR last_slot_key < :slot)', { slot })
      .execute();
    if (!claim.affected) return null;

    const config = normalizeReminderConfig(rule.config as Partial<PaymentReminderConfig>);
    const todayKey = localDateKey(now, timezone);
    const groups = await this.reminders.findGroups(rule.tenant_id, config, localToday(now, timezone));
    const lastDates = await this.reminders.lastScheduledDates(rule.id);
    return this.sendGroups(rule.tenant_id, rule, groups, {
      userId: rule.created_by || '',
      trigger: 'scheduled',
      slotKey: slot,
      channelFilter: (group, channel) =>
        isRepeatAllowed(
          lastDates.get(repeatKey(group.customer_id, group.contract_id, channel)),
          todayKey,
          config.repeat_every_days,
        ),
    });
  }

  private async sendGroups(
    tenantId: string,
    rule: NotificationRule,
    groups: PaymentReminderGroup[],
    options: {
      userId: string;
      trigger: 'manual' | 'scheduled';
      slotKey: string;
      channelFilter?: (group: PaymentReminderGroup, channel: NotificationChannel) => boolean;
    },
  ): Promise<SendSummary> {
    const summary: SendSummary = {
      customers: new Set(groups.map((group) => group.customer_id)).size,
      contracts: groups.length,
      sent: 0,
      queued: 0,
      failed: 0,
      skipped: 0,
      duplicate: 0,
    };
    const channels = (rule.channels ?? []) as NotificationChannel[];
    const brandingCache = new Map<string, Promise<ReminderBranding>>();
    const whatsappConnected = channels.includes('whatsapp')
      ? await this.reminders.isWhatsappConnected(tenantId)
      : false;
    if (!options.userId) {
      this.logger.warn(`La regla ${rule.id} no tiene usuario creador; se omite el envío.`);
      return summary;
    }
    for (const group of groups) {
      const allowed = options.channelFilter
        ? channels.filter((channel) => options.channelFilter!(group, channel))
        : channels;
      if (!allowed.length) continue;
      const results = await this.reminders.sendGroup(tenantId, group, {
        channels: allowed,
        rule,
        trigger: options.trigger,
        slotKey: options.slotKey,
        userId: options.userId,
        brandingCache,
        whatsappConnected,
      });
      results.forEach((result) => (summary[result.status] += 1));
    }
    return summary;
  }

  // ---------- Desde el contrato ----------

  async composeForContract(tenantId: string, contractId: string) {
    await this.requireContract(tenantId, contractId);
    const group = await this.contractGroup(tenantId, contractId);
    return {
      has_overdue: !!group,
      whatsapp_connected: await this.reminders.isWhatsappConnected(tenantId),
      caption: group ? buildPaymentReminderCaption(group) : '',
      ...(group ? this.groupView(group) : {}),
    };
  }

  async sendForContract(
    tenantId: string,
    userId: string,
    contractId: string,
    dto: SendContractPaymentReminderDto,
  ): Promise<{ results: ReminderChannelResult[] }> {
    await this.requireContract(tenantId, contractId);
    const kinds = (dto.kinds?.length ? dto.kinds : undefined) as PaymentReminderKind[] | undefined;
    const group = await this.contractGroup(tenantId, contractId, kinds);
    if (!group) throw new BadRequestException('Este contrato no tiene pagos vencidos.');
    const channels = (dto.channels?.length ? dto.channels : ['whatsapp']) as NotificationChannel[];
    const results = await this.reminders.sendGroup(tenantId, group, {
      channels,
      rule: null,
      trigger: 'manual',
      slotKey: `manual:${new Date().toISOString().slice(0, 19)}`,
      userId,
      caption: dto.message,
      phone: dto.phone?.trim() || null,
      email: dto.email?.trim() || null,
    });
    return { results };
  }

  private async contractGroup(tenantId: string, contractId: string, kinds?: PaymentReminderKind[]) {
    const config = normalizeReminderConfig({ kinds, min_days_overdue: 1, repeat_every_days: 1 });
    const groups = await this.reminders.findGroups(
      tenantId,
      config,
      localToday(new Date(), DEFAULT_NOTIFICATION_TIMEZONE),
      contractId,
    );
    return groups[0] ?? null;
  }

  // ---------- Historial ----------

  async deliveries(tenantId: string, query: QueryNotificationDeliveriesDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const qb = this.deliveryRepo
      .createQueryBuilder('d')
      .leftJoin('d.rule', 'r')
      .addSelect(['r.id', 'r.name'])
      .where('d.tenant_id = :tenantId', { tenantId });
    if (query.rule_id) qb.andWhere('d.rule_id = :ruleId', { ruleId: query.rule_id });
    if (query.contract_id) qb.andWhere('d.contract_id = :contractId', { contractId: query.contract_id });
    if (query.channel) qb.andWhere('d.channel = :channel', { channel: query.channel });
    if (query.status) qb.andWhere('d.status = :status', { status: query.status });
    if (query.trigger) qb.andWhere('d.trigger = :trigger', { trigger: query.trigger });
    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      qb.andWhere(
        "(d.recipient LIKE :term OR JSON_UNQUOTE(JSON_EXTRACT(d.payload, '$.customer_name')) LIKE :term OR JSON_UNQUOTE(JSON_EXTRACT(d.payload, '$.contract_number')) LIKE :term)",
        { term },
      );
    }
    qb.orderBy('d.created_at', 'DESC');
    const [rows, total] = await qb.skip((page - 1) * limit).take(limit).getManyAndCount();
    const totalPages = Math.ceil(total / limit);
    return {
      data: rows.map((row) => ({
        id: row.id,
        rule_id: row.rule_id,
        rule_name: row.rule?.name ?? null,
        customer_id: row.customer_id,
        contract_id: row.contract_id,
        channel: row.channel,
        status: row.status,
        trigger: row.trigger,
        slot_key: row.slot_key,
        recipient: row.recipient,
        error_message: row.error_message,
        whatsapp_message_id: row.whatsapp_message_id,
        payload: row.payload,
        created_at: row.created_at,
      })),
      total,
      page,
      limit,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  }

  // ---------- Apoyo ----------

  private async requireRule(tenantId: string, id: string): Promise<NotificationRule> {
    const rule = await this.ruleRepo.findOne({ where: { id, tenant_id: tenantId } });
    if (!rule) throw new NotFoundException('No se encontró la notificación.');
    return rule;
  }

  private async requireContract(tenantId: string, contractId: string): Promise<void> {
    const exists = await this.contractRepo.exist({ where: { id: contractId, tenant_id: tenantId } });
    if (!exists) throw new NotFoundException('No se encontró el contrato.');
  }

  /** El texto sugerido se guarda como null (así se actualiza si cambia el sugerido). */
  private cleanTemplate(value?: string | null): string | null {
    const text = value?.replace(/\r\n/g, '\n').trim();
    if (!text || text === DEFAULT_PAYMENT_REMINDER_TEMPLATE.trim()) return null;
    return text;
  }

  private groupView(group: PaymentReminderGroup) {
    return {
      customer_id: group.customer_id,
      customer_name: group.customer_name,
      contract_id: group.contract_id,
      contract_number: group.contract_number,
      lot: group.lot,
      phone: group.phone,
      email: group.email,
      currency: group.currency,
      items: group.items,
      pending_total: group.pending_total,
      interest_total: group.interest_total,
      total_due: group.total_due,
      total_label: formatReminderMoney(group.total_due, group.currency),
      max_days_overdue: group.max_days_overdue,
    };
  }

  private exampleGroup(): PaymentReminderGroup {
    return {
      contract_id: 'example',
      contract_number: 'CONT-1-01',
      fiscal_configuration_id: null,
      currency: 'USD',
      lot: 'lote 1, manzana 6',
      customer_id: 0,
      customer_name: 'Ana López',
      first_name: 'Ana',
      phone: '',
      email: '',
      items: [
        { id: 'a', kind: 'payment', payment_number: '3', due_date: '2026-10-05', days_overdue: 58, pending: 250, interest: 25, total: 275 },
        { id: 'b', kind: 'payment', payment_number: '4', due_date: '2026-11-05', days_overdue: 27, pending: 250, interest: 25, total: 275 },
      ],
      pending_total: 500,
      interest_total: 50,
      total_due: 550,
      max_days_overdue: 58,
    };
  }

  private toView(rule: NotificationRule) {
    const config = normalizeReminderConfig(rule.config as Partial<PaymentReminderConfig>);
    const sendTimes = Array.isArray(rule.send_times) ? rule.send_times : [];
    return {
      id: rule.id,
      type: rule.type,
      name: rule.name,
      description: rule.description,
      channels: rule.channels ?? [],
      enabled: !!rule.enabled,
      times_per_day: Number(rule.times_per_day) || 1,
      send_times: sendTimes,
      timezone: rule.timezone,
      config,
      message_template: rule.message_template ?? DEFAULT_PAYMENT_REMINDER_TEMPLATE,
      uses_default_message: !rule.message_template,
      schedule_summary: scheduleSummary(sendTimes),
      last_run_at: rule.last_run_at,
      last_slot_key: rule.last_slot_key,
      created_by: rule.created_by,
      created_at: rule.created_at,
      updated_at: rule.updated_at,
    };
  }
}
