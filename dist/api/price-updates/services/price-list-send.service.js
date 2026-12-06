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
exports.PriceListSendService = void 0;
const common_1 = require("@nestjs/common");
const axios_1 = __importDefault(require("axios"));
const crypto_1 = require("crypto");
const typeorm_1 = require("typeorm");
const mailer_configuration_service_1 = require("../../mailer-configuration/services/mailer-configuration.service");
const price_list_export_service_1 = require("./price-list-export.service");
const price_list_versions_service_1 = require("./price-list-versions.service");
let PriceListSendService = class PriceListSendService {
    dataSource;
    versions;
    exporter;
    mailer;
    constructor(dataSource, versions, exporter, mailer) {
        this.dataSource = dataSource;
        this.versions = versions;
        this.exporter = exporter;
        this.mailer = mailer;
    }
    async recipients(tenantId, versionId, query) {
        await this.versions.findVersion(tenantId, versionId);
        const assignedRows = (await this.dataSource.query(`SELECT c.id, c.name, c.lastname, c.email, c.additional_email,
              (SELECT MAX(s.sent_at) FROM price_list_version_sends s
                WHERE s.version_id = ? AND s.price_list_id = ? AND s.customer_id = c.id
                  AND s.channel = 'email' AND s.status = 'sent') AS last_sent_at
       FROM customer_price_lists cpl
       INNER JOIN customers c ON c.id = cpl.customer_id
       WHERE cpl.tenant_id = ? AND cpl.price_list_id = ?
       ORDER BY c.name ASC
       LIMIT 500`, [versionId, query.list_id, tenantId, query.list_id]));
        const assigned = assignedRows.map((row) => toRecipient(row, true));
        let results = [];
        const search = query.search?.trim();
        if (search && search.length >= 2) {
            const words = search.split(/\s+/).filter(Boolean).slice(0, 5);
            const where = ['c.tenant_id = ?'];
            const params = [versionId, query.list_id, tenantId];
            for (const word of words) {
                const term = `%${word.replace(/[\\%_]/g, '\\$&')}%`;
                where.push(`(CONCAT(IFNULL(c.name, ''), ' ', IFNULL(c.lastname, '')) LIKE ? ESCAPE '\\\\'
            OR IFNULL(c.email, '') LIKE ? ESCAPE '\\\\'
            OR IFNULL(c.additional_email, '') LIKE ? ESCAPE '\\\\')`);
                params.push(term, term, term);
            }
            const rows = (await this.dataSource.query(`SELECT c.id, c.name, c.lastname, c.email, c.additional_email,
                (SELECT MAX(s.sent_at) FROM price_list_version_sends s
                  WHERE s.version_id = ? AND s.price_list_id = ? AND s.customer_id = c.id
                    AND s.channel = 'email' AND s.status = 'sent') AS last_sent_at
         FROM customers c
         WHERE ${where.join(' AND ')}
         ORDER BY c.name ASC
         LIMIT 20`, params));
            const assignedIds = new Set(assigned.map((row) => row.customer_id));
            results = rows.map((row) => toRecipient(row, assignedIds.has(row.id)));
        }
        return { assigned, results };
    }
    async logs(tenantId, versionId) {
        await this.versions.findVersion(tenantId, versionId);
        const rows = (await this.dataSource.query(`SELECT s.id, s.price_list_id, pl.name AS price_list_name, s.customer_id,
              TRIM(CONCAT(IFNULL(c.name, ''), ' ', IFNULL(c.lastname, ''))) AS customer_name,
              s.channel, s.formats, s.to_email, s.subject, s.status, s.error_message, s.sent_at,
              TRIM(CONCAT(IFNULL(u.first_name, ''), ' ', IFNULL(u.last_name, ''))) AS sent_by_name
       FROM price_list_version_sends s
       LEFT JOIN product_price_lists pl ON pl.id = s.price_list_id
       LEFT JOIN customers c ON c.id = s.customer_id
       LEFT JOIN users u ON u.id = s.sent_by
       WHERE s.version_id = ? AND s.tenant_id = ?
       ORDER BY s.sent_at DESC
       LIMIT 500`, [versionId, tenantId]));
        return rows.map((row) => ({
            id: String(row.id),
            price_list_id: String(row.price_list_id),
            price_list_name: row.price_list_name ?? null,
            customer_id: row.customer_id ?? null,
            customer_name: row.customer_name || null,
            channel: row.channel,
            formats: String(row.formats),
            to_email: row.to_email ?? null,
            subject: row.subject ?? null,
            status: row.status,
            error_message: row.error_message ?? null,
            sent_by_name: row.sent_by_name || null,
            sent_at: String(row.sent_at),
        }));
    }
    async logDownload(tenantId, versionId, listId, format, userId) {
        await this.dataSource.query(`INSERT INTO price_list_version_sends (
         id, tenant_id, version_id, price_list_id, customer_id, channel, formats,
         to_email, subject, status, sent_by, sent_at
       ) VALUES (?, ?, ?, ?, NULL, 'download', ?, NULL, NULL, 'sent', ?, NOW())`, [(0, crypto_1.randomUUID)(), tenantId, versionId, listId, format, userId]);
    }
    async send(tenantId, versionId, userId, dto) {
        const record = await this.versions.findVersion(tenantId, versionId);
        if (record.status !== 'published') {
            throw new common_1.BadRequestException('Solo se envía la versión vigente. Publícala primero.');
        }
        const formats = [...new Set(dto.formats)];
        if (!formats.length)
            throw new common_1.BadRequestException('Elige PDF, Excel o ambos.');
        const recipients = dedupeRecipients(dto.recipients);
        if (!recipients.length)
            throw new common_1.BadRequestException('Agrega al menos un destinatario.');
        const transport = await this.resolveTransport(tenantId);
        const exportData = await this.exporter.loadData(tenantId, versionId, dto.list_id, formats.includes('pdf'));
        const files = [];
        for (const format of formats) {
            files.push(await this.exporter.render(exportData, format));
        }
        const validity = (0, price_list_export_service_1.validityText)(exportData.version.valid_from, exportData.version.valid_to);
        const subject = dto.subject?.trim() || `Lista de precios ${exportData.list.name} · vigente ${validity}`;
        const customerNames = await this.customerNames(tenantId, recipients);
        const results = [];
        for (const recipient of recipients) {
            const name = recipient.customer_id ? customerNames.get(recipient.customer_id) ?? '' : '';
            const html = buildEmailHtml({
                name,
                company: exportData.company.name,
                listName: exportData.list.name,
                versionName: exportData.version.name,
                validity,
                message: dto.message,
            });
            let status = 'sent';
            let error = null;
            try {
                await axios_1.default.post('https://api.resend.com/emails', {
                    from: transport.from,
                    to: [recipient.email],
                    subject,
                    html,
                    reply_to: transport.replyTo,
                    attachments: files.map((file) => ({
                        filename: file.filename,
                        content: file.buffer.toString('base64'),
                    })),
                }, {
                    headers: {
                        Authorization: `Bearer ${transport.apiKey}`,
                        'Content-Type': 'application/json',
                    },
                    timeout: 30000,
                });
            }
            catch (err) {
                status = 'failed';
                error = remoteError(err);
            }
            await this.dataSource.query(`INSERT INTO price_list_version_sends (
           id, tenant_id, version_id, price_list_id, customer_id, channel, formats,
           to_email, subject, status, error_message, sent_by, sent_at
         ) VALUES (?, ?, ?, ?, ?, 'email', ?, ?, ?, ?, ?, ?, NOW())`, [
                (0, crypto_1.randomUUID)(),
                tenantId,
                versionId,
                dto.list_id,
                recipient.customer_id ?? null,
                formats.join(','),
                recipient.email,
                subject.slice(0, 255),
                status,
                error ? error.slice(0, 500) : null,
                userId,
            ]);
            results.push({ email: recipient.email, customer_id: recipient.customer_id ?? null, status, error });
        }
        return {
            sent: results.filter((row) => row.status === 'sent').length,
            failed: results.filter((row) => row.status === 'failed').length,
            results,
        };
    }
    async resolveTransport(tenantId) {
        let config;
        try {
            config = await this.mailer.findActiveInternal(tenantId);
        }
        catch {
            throw new common_1.BadRequestException('No hay una configuración de correo activa. Configúrala en Sistema → Correo.');
        }
        const vendorConfig = this.mailer.decryptVendorConfig(config);
        if (config.vendor !== 'resend') {
            throw new common_1.BadRequestException(`El proveedor de correo "${config.vendor}" aún no está soportado para envío.`);
        }
        const fromEmail = 'fromEmail' in vendorConfig ? vendorConfig.fromEmail : undefined;
        const apiKey = 'apiKey' in vendorConfig ? vendorConfig.apiKey : undefined;
        if (!fromEmail || !apiKey) {
            throw new common_1.BadRequestException('La configuración de correo activa está incompleta.');
        }
        const fromName = 'fromName' in vendorConfig ? vendorConfig.fromName : undefined;
        return {
            from: fromName ? `${fromName} <${fromEmail}>` : fromEmail,
            apiKey,
            replyTo: 'replyTo' in vendorConfig ? vendorConfig.replyTo : undefined,
        };
    }
    async customerNames(tenantId, recipients) {
        const ids = recipients.map((row) => row.customer_id).filter((id) => !!id);
        if (!ids.length)
            return new Map();
        const rows = await this.dataSource.query(`SELECT id, name, lastname FROM customers WHERE tenant_id = ? AND id IN (?)`, [tenantId, ids]);
        return new Map(rows.map((row) => [row.id, [row.name, row.lastname].filter(Boolean).join(' ').trim()]));
    }
};
exports.PriceListSendService = PriceListSendService;
exports.PriceListSendService = PriceListSendService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        price_list_versions_service_1.PriceListVersionsService,
        price_list_export_service_1.PriceListExportService,
        mailer_configuration_service_1.MailerConfigurationService])
], PriceListSendService);
function toRecipient(row, assigned) {
    return {
        customer_id: row.id,
        name: [row.name, row.lastname].filter(Boolean).join(' ').trim() || 'Sin nombre',
        email: row.email?.trim() || null,
        additional_email: row.additional_email?.trim() || null,
        assigned,
        last_sent_at: row.last_sent_at ? String(row.last_sent_at) : null,
    };
}
function dedupeRecipients(recipients) {
    const seen = new Set();
    const out = [];
    for (const recipient of recipients) {
        const email = recipient.email.trim().toLowerCase();
        if (!email || seen.has(email))
            continue;
        seen.add(email);
        out.push({ customer_id: recipient.customer_id, email });
    }
    return out;
}
function remoteError(err) {
    const anyErr = err;
    const remote = anyErr?.response?.data?.message || anyErr?.response?.data?.error || anyErr?.message;
    return typeof remote === 'string' && remote ? remote : 'No se pudo enviar el correo';
}
function escapeHtml(value) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
function buildEmailHtml(input) {
    const greeting = input.name ? `Hola ${escapeHtml(input.name)},` : 'Hola,';
    const body = escapeHtml(input.message?.trim() ||
        `Te compartimos nuestra lista de precios vigente. Cualquier duda o pedido estamos a tus órdenes.`).replace(/\n/g, '<br/>');
    return `
    <div style="background:#f1f5f9;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
        <div style="padding:20px 24px;border-bottom:1px solid #e2e8f0;">
          <div style="font-size:11px;letter-spacing:1.2px;font-weight:bold;color:#0f766e;">LISTA DE PRECIOS</div>
          <div style="font-size:20px;font-weight:bold;color:#0f172a;margin-top:4px;">${escapeHtml(input.listName)}</div>
          <div style="font-size:13px;color:#64748b;margin-top:2px;">${escapeHtml(input.company)}</div>
        </div>
        <div style="padding:20px 24px;color:#1e293b;font-size:14px;line-height:1.6;">
          <p style="margin:0 0 12px;">${greeting}</p>
          <p style="margin:0 0 16px;">${body}</p>
          <table style="width:100%;border-collapse:collapse;background:#f8fafc;border-radius:8px;">
            <tr>
              <td style="padding:10px 14px;font-size:12px;color:#64748b;">Versión</td>
              <td style="padding:10px 14px;font-size:13px;color:#0f172a;font-weight:bold;text-align:right;">${escapeHtml(input.versionName)}</td>
            </tr>
            <tr>
              <td style="padding:10px 14px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">Vigencia</td>
              <td style="padding:10px 14px;font-size:13px;color:#0f766e;font-weight:bold;text-align:right;border-top:1px solid #e2e8f0;">${escapeHtml(input.validity)}</td>
            </tr>
          </table>
          <p style="margin:16px 0 0;font-size:12px;color:#64748b;">La lista va adjunta a este correo.</p>
        </div>
      </div>
    </div>
  `;
}
//# sourceMappingURL=price-list-send.service.js.map