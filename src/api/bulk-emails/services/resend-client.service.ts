import { BadRequestException, Injectable } from '@nestjs/common';
import axios, { AxiosResponse } from 'axios';
import type { ResendConfig } from '../../mailer-configuration/interfaces/vendor-config.interface';
import { MailerConfigurationService } from '../../mailer-configuration/services/mailer-configuration.service';
import { RESEND_API, TRACKED_EVENTS } from '../bulk-emails.constants';

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  unsubscribe_url: string;
  recipient_id?: string;
}

/**
 * sent: aceptado · retry: intentar igual más tarde · quota_day / quota_month: se acabó el plan
 * auth: la llave o el dominio no sirven · invalid: Resend rechazó el contenido o una dirección.
 */
export type SendOutcome =
  | { kind: 'sent'; ids: Array<string | null> }
  | { kind: 'retry' | 'rate' | 'quota_day' | 'quota_month' | 'auth' | 'invalid'; message: string };

/** Llamadas a Resend con la cuenta que cada organización ya tiene en Configuración › Correo. */
@Injectable()
export class ResendClientService {
  constructor(private readonly mailer: MailerConfigurationService) {}

  /** Cuenta activa, o null si no hay una de Resend completa. */
  async account(tenantId: string): Promise<ResendConfig | null> {
    try {
      const config = await this.mailer.findActiveInternal(tenantId);
      if (config.vendor !== 'resend') return null;
      const vendor = this.mailer.decryptVendorConfig(config) as ResendConfig;
      return vendor.apiKey && vendor.fromEmail ? vendor : null;
    } catch {
      return null;
    }
  }

  async requireAccount(tenantId: string): Promise<ResendConfig> {
    const account = await this.account(tenantId);
    if (!account) {
      throw new BadRequestException('Falta la cuenta de Resend con correo de salida. Agrégala en Configuración › Correo.');
    }
    return account;
  }

  async sendBatch(account: ResendConfig, emails: OutgoingEmail[], key: string): Promise<SendOutcome> {
    return this.outcome(await this.call(account, 'post', '/emails/batch', emails.map((email) => this.payload(account, email)), key), (data) =>
      emails.map((_email, index) => data?.data?.[index]?.id ?? null),
    );
  }

  async sendOne(account: ResendConfig, email: OutgoingEmail, key: string): Promise<SendOutcome> {
    return this.outcome(await this.call(account, 'post', '/emails', this.payload(account, email), key), (data) => [data?.id ?? null]);
  }

  /** Da de alta el aviso de entregas. La llave puede ser solo de envío: en ese caso Resend lo rechaza. */
  async createWebhook(account: ResendConfig, endpoint: string): Promise<{ id: string; secret: string }> {
    const response = await this.call(account, 'post', '/webhooks', { endpoint, events: TRACKED_EVENTS });
    if (response && response.status < 300 && response.data?.signing_secret) {
      return { id: response.data.id, secret: response.data.signing_secret };
    }
    if (response && [401, 403].includes(response.status)) {
      throw new BadRequestException('La llave de Resend solo sirve para enviar. Da de alta el aviso a mano con los pasos de abajo.');
    }
    throw new BadRequestException(`Resend no activó el seguimiento: ${this.message(response)}`);
  }

  async deleteWebhook(account: ResendConfig, id: string): Promise<boolean> {
    const response = await this.call(account, 'delete', `/webhooks/${encodeURIComponent(id)}`);
    return !!response && (response.status < 300 || response.status === 404);
  }

  private payload(account: ResendConfig, email: OutgoingEmail): Record<string, unknown> {
    const name = account.fromName?.replace(/["\\<>\r\n]/g, '').trim();
    return {
      from: name ? `"${name}" <${account.fromEmail}>` : account.fromEmail,
      to: [email.to],
      subject: email.subject,
      html: email.html,
      reply_to: account.replyTo || undefined,
      // Botón «Cancelar suscripción» de Gmail y Outlook (obligatorio en envíos masivos).
      headers: {
        'List-Unsubscribe': `<${email.unsubscribe_url}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
      tags: email.recipient_id ? [{ name: 'recipient', value: email.recipient_id }] : undefined,
    };
  }

  private async call(
    account: ResendConfig,
    method: 'post' | 'delete',
    path: string,
    data?: unknown,
    key?: string,
  ): Promise<AxiosResponse | null> {
    try {
      return await axios.request({
        method,
        url: `${RESEND_API}${path}`,
        data,
        timeout: 30_000,
        validateStatus: () => true,
        headers: {
          Authorization: `Bearer ${account.apiKey}`,
          'Content-Type': 'application/json',
          ...(key ? { 'Idempotency-Key': key } : {}),
        },
      });
    } catch {
      return null;
    }
  }

  private outcome(response: AxiosResponse | null, ids: (data: any) => Array<string | null>): SendOutcome {
    if (!response) return { kind: 'retry', message: 'Sin respuesta de Resend' };
    const { status, data } = response;
    if (status < 300) return { kind: 'sent', ids: ids(data) };
    const name = String(data?.name ?? '');
    const message = this.message(response);
    // Misma llave con otro contenido: el lote ya se había aceptado antes.
    if (name === 'invalid_idempotent_request') return { kind: 'sent', ids: ids(null) };
    if (status === 429) {
      if (name === 'daily_quota_exceeded') return { kind: 'quota_day', message };
      if (name === 'monthly_quota_exceeded') return { kind: 'quota_month', message };
      return { kind: 'rate', message };
    }
    if (status === 401 || status === 403) return { kind: 'auth', message };
    if (status === 409 || status >= 500) return { kind: 'retry', message };
    return { kind: 'invalid', message };
  }

  private message(response: AxiosResponse | null): string {
    return response ? String(response.data?.message ?? `respuesta ${response.status}`).slice(0, 200) : 'sin respuesta';
  }
}
