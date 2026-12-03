import { HttpException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, LessThanOrEqual, Repository } from 'typeorm';
import { Contract } from '../../../entities/contracts/contract.entity';
import { ContractDownpaymentPayment } from '../../../entities/contracts/contract-downpayment-payment.entity';
import { Payment } from '../../../entities/contracts/payment.entity';
import { NotificationDelivery } from '../../../entities/notifications/notification-delivery.entity';
import { NotificationRule } from '../../../entities/notifications/notification-rule.entity';
import { PaymentReceiptService } from '../../contracts/contract-payments/payment-receipt.service';
import { resolveReceiptWhatsappPhone } from '../../contracts/contract-payments/payment-receipt-whatsapp.util';
import { WhatsappMessageService } from '../../whatsapp/services/whatsapp-message.service';
import { WhatsappSessionService } from '../../whatsapp/services/whatsapp-session.service';
import { WHATSAPP_NOT_CONNECTED_MESSAGE } from '../../whatsapp/utils/whatsapp-errors';
import {
  NotificationChannel,
  NotificationDeliveryStatus,
  NotificationTrigger,
  PAYMENT_REMINDER_REFERENCE_TYPE,
  PaymentReminderConfig,
  SMS_NOT_AVAILABLE_MESSAGE,
} from '../notifications.constants';
import {
  buildPaymentReminderCaption,
  buildPaymentReminderGroups,
  formatReminderDate,
  formatReminderMoney,
  PaymentReminderGroup,
  paymentReminderEmailHtml,
  paymentReminderSubject,
  reminderItemLabel,
  reminderPayloadSummary,
  ReminderContractInput,
  ReminderInstallmentInput,
} from '../utils/payment-reminder.util';
import { ReminderImageInput, renderPaymentReminderImage } from '../utils/payment-reminder-image.util';

export interface ReminderBranding {
  organization_name: string;
  organization_rfc: string;
  logo_data: string;
}

export interface ReminderSendOptions {
  channels: NotificationChannel[];
  rule: NotificationRule | null;
  trigger: NotificationTrigger;
  slotKey: string;
  userId: string;
  caption?: string | null;
  phone?: string | null;
  email?: string | null;
  /** Caché de razón social/logo por contrato fiscal durante un envío masivo. */
  brandingCache?: Map<string, Promise<ReminderBranding>>;
  /** Estado de WhatsApp ya consultado (envíos masivos: una sola consulta). */
  whatsappConnected?: boolean;
}

export interface ReminderChannelResult {
  channel: NotificationChannel;
  status: NotificationDeliveryStatus | 'duplicate';
  error_message: string | null;
  delivery_id: string | null;
  recipient: string | null;
}

const IMAGE_CID = 'payment-reminder';
const CHUNK = 500;

/**
 * Recordatorios de pago vencido: busca las cuotas vencidas (mensualidades y/o enganche),
 * arma el texto y la imagen, envía por canal y registra cada envío en
 * notification_deliveries. Un canal que falla no detiene a los demás ni al envío masivo.
 */
@Injectable()
export class PaymentReminderService {
  private readonly logger = new Logger(PaymentReminderService.name);

  constructor(
    @InjectRepository(Contract)
    private readonly contractRepo: Repository<Contract>,
    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,
    @InjectRepository(ContractDownpaymentPayment)
    private readonly downpaymentRepo: Repository<ContractDownpaymentPayment>,
    @InjectRepository(NotificationDelivery)
    private readonly deliveryRepo: Repository<NotificationDelivery>,
    private readonly receipts: PaymentReceiptService,
    private readonly whatsapp: WhatsappMessageService,
    private readonly sessions: WhatsappSessionService,
  ) {}

  /** Clientes/contratos con cuotas vencidas hoy (fecha local `today`). */
  async findGroups(
    tenantId: string,
    config: PaymentReminderConfig,
    today: Date,
    contractId?: string,
  ): Promise<PaymentReminderGroup[]> {
    const cutoff = new Date(today.getFullYear(), today.getMonth(), today.getDate() - config.min_days_overdue);
    const cutoffKey = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
    const baseWhere = {
      tenant_id: tenantId,
      status: In(['pendiente', 'parcial']),
      due_date: LessThanOrEqual(cutoffKey as unknown as Date),
      ...(contractId ? { contract_id: contractId } : {}),
    };

    const installments = new Map<string, ReminderInstallmentInput[]>();
    const push = (contract: string, row: ReminderInstallmentInput) => {
      const list = installments.get(contract) ?? [];
      list.push(row);
      installments.set(contract, list);
    };

    if (config.kinds.includes('payment')) {
      const rows = await this.paymentRepo.find({
        where: baseWhere,
        select: [
          'id', 'contract_id', 'payment_number', 'amount', 'amount_pending', 'status',
          'due_date', 'late_interest_amount', 'late_interest_waived',
        ],
      });
      rows.forEach((row) => push(row.contract_id, { ...row, kind: 'payment' }));
    }
    if (config.kinds.includes('downpayment')) {
      const rows = await this.downpaymentRepo.find({
        where: baseWhere,
        select: ['id', 'contract_id', 'payment_number', 'amount', 'amount_pending', 'status', 'due_date'],
      });
      rows.forEach((row) => push(row.contract_id, { ...row, kind: 'downpayment' }));
    }
    if (!installments.size) return [];

    const ids = [...installments.keys()];
    const contracts: Contract[] = [];
    for (let i = 0; i < ids.length; i += CHUNK) {
      contracts.push(
        ...(await this.contractRepo.find({
          where: { tenant_id: tenantId, id: In(ids.slice(i, i + CHUNK)) },
          relations: ['customer', 'property'],
        })),
      );
    }

    const inputs: ReminderContractInput[] = contracts.map((contract) => {
      const property = contract.property;
      const lotBits = [
        property?.lot_number ? `lote ${property.lot_number}` : '',
        property?.block ? `manzana ${property.block}` : '',
      ].filter(Boolean);
      return {
        id: contract.id,
        contract_number: contract.contract_number,
        status: contract.status,
        currency: contract.currency,
        interest_rate: contract.interest_rate,
        payment_due_day: contract.payment_due_day,
        fiscal_configuration_id: contract.fiscal_configuration_id,
        lot: lotBits.join(', ') || property?.code || '',
        customer: contract.customer ?? null,
        installments: installments.get(contract.id) ?? [],
      };
    });
    return buildPaymentReminderGroups(inputs, config, today);
  }

  async isWhatsappConnected(tenantId: string): Promise<boolean> {
    try {
      await this.sessions.requireConnected(tenantId);
      return true;
    } catch {
      return false;
    }
  }

  branding(
    tenantId: string,
    group: PaymentReminderGroup,
    cache?: Map<string, Promise<ReminderBranding>>,
  ): Promise<ReminderBranding> {
    const key = group.fiscal_configuration_id || '__default';
    const cached = cache?.get(key);
    if (cached) return cached;
    const pending = this.receipts
      .branding(tenantId, group.fiscal_configuration_id)
      .catch((): ReminderBranding => ({ organization_name: '', organization_rfc: '', logo_data: '' }));
    cache?.set(key, pending);
    return pending;
  }

  imageInput(group: PaymentReminderGroup, branding: ReminderBranding): ReminderImageInput {
    return {
      organizationName: branding.organization_name,
      organizationRfc: branding.organization_rfc || null,
      logoData: branding.logo_data || null,
      customerName: group.customer_name,
      totalDue: formatReminderMoney(group.total_due, group.currency),
      interestTotal: group.interest_total > 0 ? formatReminderMoney(group.interest_total, group.currency) : null,
      contractNumber: group.contract_number,
      lot: group.lot || null,
      items: group.items.map((item) => ({
        label: reminderItemLabel(item),
        dueDate: formatReminderDate(item.due_date),
        daysOverdue: item.days_overdue,
        total: formatReminderMoney(item.total, group.currency),
        interest: item.interest > 0 ? formatReminderMoney(item.interest, group.currency) : null,
      })),
    };
  }

  async renderImage(tenantId: string, group: PaymentReminderGroup, cache?: Map<string, Promise<ReminderBranding>>) {
    const branding = await this.branding(tenantId, group, cache);
    try {
      return { branding, image: renderPaymentReminderImage(this.imageInput(group, branding)) };
    } catch (error) {
      this.logger.warn(`No se pudo generar la imagen del recordatorio: ${(error as Error)?.message}`);
      return { branding, image: null as Buffer | null };
    }
  }

  /** Envía el recordatorio de un cliente/contrato por cada canal y lo registra. */
  async sendGroup(
    tenantId: string,
    group: PaymentReminderGroup,
    options: ReminderSendOptions,
  ): Promise<ReminderChannelResult[]> {
    const caption = options.caption?.trim() || buildPaymentReminderCaption(group, options.rule?.message_template);
    let rendered: Promise<{ branding: ReminderBranding; image: Buffer | null }> | null = null;
    const render = () => (rendered ??= this.renderImage(tenantId, group, options.brandingCache));
    const results: ReminderChannelResult[] = [];

    for (const channel of [...new Set(options.channels)]) {
      const delivery = await this.claim(tenantId, group, channel, options);
      if (!delivery) {
        results.push({ channel, status: 'duplicate', error_message: null, delivery_id: null, recipient: null });
        continue;
      }
      let outcome: Pick<NotificationDelivery, 'status' | 'error_message' | 'whatsapp_message_id' | 'recipient'>;
      try {
        if (channel === 'sms') {
          outcome = { status: 'skipped', error_message: SMS_NOT_AVAILABLE_MESSAGE, whatsapp_message_id: null, recipient: null };
        } else if (channel === 'whatsapp') {
          outcome = await this.sendWhatsapp(tenantId, group, caption, options, render);
        } else {
          outcome = await this.sendEmail(tenantId, group, caption, options, render);
        }
      } catch (error) {
        const message =
          error instanceof HttpException
            ? String((error.getResponse() as any)?.message ?? error.message)
            : 'No se pudo enviar el recordatorio.';
        this.logger.warn(`Recordatorio ${channel} falló (${group.contract_number}): ${(error as Error)?.message}`);
        outcome = { status: 'failed', error_message: message, whatsapp_message_id: null, recipient: delivery.recipient };
      }
      await this.deliveryRepo.update(
        { id: delivery.id },
        {
          status: outcome.status,
          error_message: outcome.error_message ? outcome.error_message.slice(0, 500) : null,
          whatsapp_message_id: outcome.whatsapp_message_id ?? null,
          recipient: outcome.recipient ? outcome.recipient.slice(0, 190) : null,
        },
      );
      results.push({
        channel,
        status: outcome.status as NotificationDeliveryStatus,
        error_message: outcome.error_message ?? null,
        delivery_id: delivery.id,
        recipient: outcome.recipient ?? null,
      });
    }
    return results;
  }

  /**
   * Registra el envío ANTES de mandarlo. Si el índice único ya tiene ese horario
   * (otra instancia o doble clic), devuelve null y no se manda nada.
   */
  private async claim(
    tenantId: string,
    group: PaymentReminderGroup,
    channel: NotificationChannel,
    options: ReminderSendOptions,
  ): Promise<NotificationDelivery | null> {
    try {
      return await this.deliveryRepo.save(
        this.deliveryRepo.create({
          tenant_id: tenantId,
          rule_id: options.rule?.id ?? null,
          customer_id: group.customer_id,
          contract_id: group.contract_id,
          channel,
          status: 'queued',
          trigger: options.trigger,
          slot_key: options.slotKey,
          payload: reminderPayloadSummary(group),
          created_by: options.userId || null,
        }),
      );
    } catch (error) {
      const code = (error as any)?.code || (error as any)?.driverError?.code;
      if (code === 'ER_DUP_ENTRY') return null;
      throw error;
    }
  }

  private async sendWhatsapp(
    tenantId: string,
    group: PaymentReminderGroup,
    caption: string,
    options: ReminderSendOptions,
    render: () => Promise<{ branding: ReminderBranding; image: Buffer | null }>,
  ) {
    const destination = resolveReceiptWhatsappPhone(
      options.phone || group.phone,
      null,
      process.env.WHATSAPP_DEFAULT_COUNTRY_CODE?.trim(),
    );
    if ('error' in destination) {
      return {
        status: 'skipped',
        error_message: group.phone || options.phone ? destination.error : 'El cliente no tiene teléfono registrado.',
        whatsapp_message_id: null,
        recipient: options.phone || group.phone || null,
      };
    }
    const connected = options.whatsappConnected ?? (await this.isWhatsappConnected(tenantId));
    if (!connected) {
      return { status: 'failed', error_message: WHATSAPP_NOT_CONNECTED_MESSAGE, whatsapp_message_id: null, recipient: destination.phone };
    }
    const { image } = await render();
    const reference = { reference_type: PAYMENT_REMINDER_REFERENCE_TYPE, reference_id: group.contract_id };
    const message = image
      ? await this.whatsapp.sendBuffer(tenantId, options.userId, {
          phone: destination.phone,
          data: image,
          file_name: `Recordatorio de pago - ${group.contract_number || 'contrato'}.png`,
          mimetype: 'image/png',
          caption,
          ...reference,
        })
      : await this.whatsapp.sendText(tenantId, options.userId, { phone: destination.phone, text: caption, ...reference });
    return { status: 'queued', error_message: null, whatsapp_message_id: message.id, recipient: destination.phone };
  }

  private async sendEmail(
    tenantId: string,
    group: PaymentReminderGroup,
    caption: string,
    options: ReminderSendOptions,
    render: () => Promise<{ branding: ReminderBranding; image: Buffer | null }>,
  ) {
    const email = String(options.email || group.email || '').trim();
    if (!email) {
      return { status: 'skipped', error_message: 'El cliente no tiene correo registrado.', whatsapp_message_id: null, recipient: null };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { status: 'skipped', error_message: 'El correo no es válido.', whatsapp_message_id: null, recipient: email };
    }
    const { branding, image } = await render();
    await this.receipts.sendEmail(tenantId, {
      toEmail: email,
      subject: paymentReminderSubject(group, branding.organization_name),
      html: paymentReminderEmailHtml(caption, image ? IMAGE_CID : null),
      attachments: image
        ? [{ filename: 'recordatorio-de-pago.png', content: image.toString('base64'), content_id: IMAGE_CID }]
        : [],
    });
    return { status: 'sent', error_message: null, whatsapp_message_id: null, recipient: email };
  }

  /** Última fecha local ('AAAA-MM-DD') con envío programado por cliente·contrato·canal de una regla. */
  async lastScheduledDates(ruleId: string): Promise<Map<string, string>> {
    const rows: Array<{ customer_id: number; contract_id: string; channel: string; last_date: string }> =
      await this.deliveryRepo
        .createQueryBuilder('d')
        .select('d.customer_id', 'customer_id')
        .addSelect('d.contract_id', 'contract_id')
        .addSelect('d.channel', 'channel')
        .addSelect('MAX(LEFT(d.slot_key, 10))', 'last_date')
        .where('d.rule_id = :ruleId', { ruleId })
        .andWhere('d.trigger = :trigger', { trigger: 'scheduled' })
        .andWhere("d.status IN ('sent', 'queued')")
        .groupBy('d.customer_id')
        .addGroupBy('d.contract_id')
        .addGroupBy('d.channel')
        .getRawMany();
    return new Map(rows.map((row) => [repeatKey(row.customer_id, row.contract_id, row.channel), row.last_date]));
  }
}

export function repeatKey(customerId: number | string, contractId: string, channel: string): string {
  return `${customerId}|${contractId}|${channel}`;
}
