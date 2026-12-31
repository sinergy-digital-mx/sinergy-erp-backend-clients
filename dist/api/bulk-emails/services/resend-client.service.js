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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResendClientService = void 0;
const common_1 = require("@nestjs/common");
const axios_1 = __importDefault(require("axios"));
const mailer_configuration_service_1 = require("../../mailer-configuration/services/mailer-configuration.service");
const bulk_emails_constants_1 = require("../bulk-emails.constants");
let ResendClientService = class ResendClientService {
    mailer;
    constructor(mailer) {
        this.mailer = mailer;
    }
    async account(tenantId) {
        try {
            const config = await this.mailer.findActiveInternal(tenantId);
            if (config.vendor !== 'resend')
                return null;
            const vendor = this.mailer.decryptVendorConfig(config);
            return vendor.apiKey && vendor.fromEmail ? vendor : null;
        }
        catch {
            return null;
        }
    }
    async requireAccount(tenantId) {
        const account = await this.account(tenantId);
        if (!account) {
            throw new common_1.BadRequestException('Falta la cuenta de Resend con correo de salida. Agrégala en Configuración › Correo.');
        }
        return account;
    }
    async sendBatch(account, emails, key) {
        return this.outcome(await this.call(account, 'post', '/emails/batch', emails.map((email) => this.payload(account, email)), key), (data) => emails.map((_email, index) => data?.data?.[index]?.id ?? null));
    }
    async sendOne(account, email, key) {
        return this.outcome(await this.call(account, 'post', '/emails', this.payload(account, email), key), (data) => [data?.id ?? null]);
    }
    async createWebhook(account, endpoint) {
        const response = await this.call(account, 'post', '/webhooks', { endpoint, events: bulk_emails_constants_1.TRACKED_EVENTS });
        if (response && response.status < 300 && response.data?.signing_secret) {
            return { id: response.data.id, secret: response.data.signing_secret };
        }
        if (response && [401, 403].includes(response.status)) {
            throw new common_1.BadRequestException('La llave de Resend solo sirve para enviar. Da de alta el aviso a mano con los pasos de abajo.');
        }
        throw new common_1.BadRequestException(`Resend no activó el seguimiento: ${this.message(response)}`);
    }
    async deleteWebhook(account, id) {
        const response = await this.call(account, 'delete', `/webhooks/${encodeURIComponent(id)}`);
        return !!response && (response.status < 300 || response.status === 404);
    }
    payload(account, email) {
        const name = account.fromName?.replace(/["\\<>\r\n]/g, '').trim();
        return {
            from: name ? `"${name}" <${account.fromEmail}>` : account.fromEmail,
            to: [email.to],
            subject: email.subject,
            html: email.html,
            reply_to: account.replyTo || undefined,
            headers: {
                'List-Unsubscribe': `<${email.unsubscribe_url}>`,
                'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
            },
            tags: email.recipient_id ? [{ name: 'recipient', value: email.recipient_id }] : undefined,
        };
    }
    async call(account, method, path, data, key) {
        try {
            return await axios_1.default.request({
                method,
                url: `${bulk_emails_constants_1.RESEND_API}${path}`,
                data,
                timeout: 30_000,
                validateStatus: () => true,
                headers: {
                    Authorization: `Bearer ${account.apiKey}`,
                    'Content-Type': 'application/json',
                    ...(key ? { 'Idempotency-Key': key } : {}),
                },
            });
        }
        catch {
            return null;
        }
    }
    outcome(response, ids) {
        if (!response)
            return { kind: 'retry', message: 'Sin respuesta de Resend' };
        const { status, data } = response;
        if (status < 300)
            return { kind: 'sent', ids: ids(data) };
        const name = String(data?.name ?? '');
        const message = this.message(response);
        if (name === 'invalid_idempotent_request')
            return { kind: 'sent', ids: ids(null) };
        if (status === 429) {
            if (name === 'daily_quota_exceeded')
                return { kind: 'quota_day', message };
            if (name === 'monthly_quota_exceeded')
                return { kind: 'quota_month', message };
            return { kind: 'rate', message };
        }
        if (status === 401 || status === 403)
            return { kind: 'auth', message };
        if (status === 409 || status >= 500)
            return { kind: 'retry', message };
        return { kind: 'invalid', message };
    }
    message(response) {
        return response ? String(response.data?.message ?? `respuesta ${response.status}`).slice(0, 200) : 'sin respuesta';
    }
};
exports.ResendClientService = ResendClientService;
exports.ResendClientService = ResendClientService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [mailer_configuration_service_1.MailerConfigurationService])
], ResendClientService);
//# sourceMappingURL=resend-client.service.js.map