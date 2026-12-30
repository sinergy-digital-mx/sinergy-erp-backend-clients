import { BadRequestException, Injectable } from '@nestjs/common';
import axios from 'axios';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import { MailerConfigurationService } from '../../mailer-configuration/services/mailer-configuration.service';
import { QueryRecipientsDto, SendPriceListDto } from '../dto/price-list-version.dto';
import { PriceListExportService, PriceListFile, versionTitle, versionValidity } from './price-list-export.service';
import { PriceListFormatService } from './price-list-format.service';
import type { PriceListLayout } from '../utils/price-list-layout.util';
import { CurrentVersion, PriceListVersionsService, VersionRef, todayText } from './price-list-versions.service';
import { PriceListView, PriceUpdateDataService } from './price-update-data.service';

type FormatFile = PriceListLayout['file'];

/** Tarjeta de una lista en Envío de listas: siempre los precios en uso, haya o no borrador. */
export interface PriceListCard extends PriceListView {
  product_count: number;
  customer_count: number;
  /** Clientes con la lista y sin correo. */
  missing_email: number;
  /** Versión de la que salen los precios en uso; null = no han salido de ninguna. */
  version: (CurrentVersion & { expired: boolean }) | null;
  /** Borrador que está cambiando esta lista. */
  draft: VersionRef | null;
  last_sent_at: string | null;
  /** Clientes que ya recibieron los precios en uso. */
  sent_count: number;
  has_format: boolean;
  /** Archivo que pide el formato general. */
  format_file: FormatFile | null;
  /** Clientes con formato propio en esta lista. */
  customer_formats: number;
}

export interface RecipientView {
  customer_id: string;
  name: string;
  email: string | null;
  additional_email: string | null;
  assigned: boolean;
  last_sent_at: string | null;
  /** Ya se le mandaron los precios en uso. */
  is_current: boolean;
  /** Archivo que pide su propio formato; null = no tiene formato propio en esta lista. */
  format_file: FormatFile | null;
}

export interface SendLogView {
  id: string;
  price_list_id: string;
  price_list_name: string | null;
  version_name: string | null;
  customer_id: string | null;
  customer_name: string | null;
  channel: 'email' | 'download';
  formats: string;
  to_email: string | null;
  subject: string | null;
  status: 'sent' | 'failed';
  error_message: string | null;
  sent_by_name: string | null;
  sent_at: string;
}

export interface SendResult {
  sent: number;
  failed: number;
  results: Array<{ email: string; customer_id: string | null; status: 'sent' | 'failed'; error: string | null }>;
}

/** Envío de listas: tarjetas, destinatarios, correo y bitácora. No depende de borradores. */
@Injectable()
export class PriceListSendService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly versions: PriceListVersionsService,
    private readonly data: PriceUpdateDataService,
    private readonly exporter: PriceListExportService,
    private readonly formats: PriceListFormatService,
    private readonly mailer: MailerConfigurationService,
  ) {}

  async overview(tenantId: string): Promise<PriceListCard[]> {
    const [lists, products, versions, drafts, customers, sends, formats] = await Promise.all([
      this.data.loadLists(tenantId, { activeOnly: true }),
      this.data.countPricedProducts(tenantId),
      this.versions.currentByList(tenantId),
      this.versions.draftsByList(tenantId),
      this.dataSource.query(
        `SELECT cpl.price_list_id AS id, COUNT(*) AS total,
                SUM(NULLIF(TRIM(c.email), '') IS NULL AND NULLIF(TRIM(c.additional_email), '') IS NULL) AS missing
         FROM customer_price_lists cpl
         INNER JOIN customers c ON c.id = cpl.customer_id
         WHERE cpl.tenant_id = ? GROUP BY cpl.price_list_id`,
        [tenantId],
      ) as Promise<Array<{ id: string; total: string; missing: string }>>,
      this.dataSource.query(
        `SELECT price_list_id AS id, COALESCE(customer_id, to_email) AS target, MAX(sent_at) AS last_sent_at
         FROM price_list_version_sends
         WHERE tenant_id = ? AND channel = 'email' AND status = 'sent'
         GROUP BY price_list_id, COALESCE(customer_id, to_email)`,
        [tenantId],
      ) as Promise<Array<{ id: string; target: string; last_sent_at: string }>>,
      this.dataSource.query(
        `SELECT price_list_id AS id, SUM(customer_id = '') AS general, SUM(customer_id <> '') AS own,
                MAX(IF(customer_id = '', JSON_UNQUOTE(JSON_EXTRACT(layout, '$.file')), NULL)) AS file
         FROM price_list_formats WHERE tenant_id = ? GROUP BY price_list_id`,
        [tenantId],
      ) as Promise<Array<{ id: string; general: string; own: string; file: FormatFile | null }>>,
    ]);
    const customersByList = new Map(customers.map((row) => [row.id, row]));
    const formatsByList = new Map(formats.map((row) => [row.id, row]));
    const today = todayText();
    return lists.map((list) => {
      const version = versions.get(list.id) ?? null;
      const sent = sends.filter((row) => row.id === list.id);
      const last = sent.reduce<string | null>((max, row) => (!max || row.last_sent_at > max ? row.last_sent_at : max), null);
      return {
        ...list,
        product_count: products.get(list.id) ?? 0,
        customer_count: Number(customersByList.get(list.id)?.total ?? 0),
        missing_email: Number(customersByList.get(list.id)?.missing ?? 0),
        version: version && { ...version, expired: !!version.valid_to && version.valid_to < today },
        draft: drafts.get(list.id) ?? null,
        last_sent_at: last,
        sent_count: sent.filter((row) => isCurrent(row.last_sent_at, version)).length,
        has_format: Number(formatsByList.get(list.id)?.general ?? 0) > 0,
        format_file: formatsByList.get(list.id)?.file ?? null,
        customer_formats: Number(formatsByList.get(list.id)?.own ?? 0),
      };
    });
  }

  /** Clientes con esa lista asignada y, si llega `search`, coincidencias de todo el catálogo. */
  async recipients(
    tenantId: string,
    listId: string,
    query: QueryRecipientsDto,
  ): Promise<{ assigned: RecipientView[]; results: RecipientView[] }> {
    await this.exporter.requireList(tenantId, listId);
    const version = (await this.versions.currentByList(tenantId)).get(listId) ?? null;
    const assignedRows = (await this.dataSource.query(
      `SELECT ${RECIPIENT_SQL}
       FROM customer_price_lists cpl
       INNER JOIN customers c ON c.id = cpl.customer_id
       WHERE cpl.tenant_id = ? AND cpl.price_list_id = ?
       ORDER BY c.name ASC
       LIMIT 500`,
      [tenantId, listId, listId, tenantId, listId],
    )) as CustomerRow[];
    const assigned = assignedRows.map((row) => toRecipient(row, true, version));

    let results: RecipientView[] = [];
    const search = query.search?.trim();
    if (search && search.length >= 2) {
      const words = search.split(/\s+/).filter(Boolean).slice(0, 5);
      const where = ['c.tenant_id = ?'];
      const params: unknown[] = [tenantId, listId, listId, tenantId];
      for (const word of words) {
        const term = `%${word.replace(/[\\%_]/g, '\\$&')}%`;
        where.push(
          `(CONCAT(IFNULL(c.name, ''), ' ', IFNULL(c.lastname, '')) LIKE ? ESCAPE '\\\\'
            OR IFNULL(c.email, '') LIKE ? ESCAPE '\\\\'
            OR IFNULL(c.additional_email, '') LIKE ? ESCAPE '\\\\')`,
        );
        params.push(term, term, term);
      }
      const rows = (await this.dataSource.query(
        `SELECT ${RECIPIENT_SQL}
         FROM customers c
         WHERE ${where.join(' AND ')}
         ORDER BY c.name ASC
         LIMIT 20`,
        params,
      )) as CustomerRow[];
      const assignedIds = new Set(assigned.map((row) => row.customer_id));
      results = rows.map((row) => toRecipient(row, assignedIds.has(String(row.id)), version));
    }
    return { assigned, results };
  }

  /** Últimas descargas y correos de todas las listas. */
  async logs(tenantId: string): Promise<SendLogView[]> {
    const rows = (await this.dataSource.query(
      `SELECT s.id, s.price_list_id, pl.name AS price_list_name, v.name AS version_name, s.customer_id,
              TRIM(CONCAT(IFNULL(c.name, ''), ' ', IFNULL(c.lastname, ''))) AS customer_name,
              s.channel, s.formats, s.to_email, s.subject, s.status, s.error_message, s.sent_at,
              TRIM(CONCAT(IFNULL(u.first_name, ''), ' ', IFNULL(u.last_name, ''))) AS sent_by_name
       FROM price_list_version_sends s
       LEFT JOIN product_price_lists pl ON pl.id = s.price_list_id
       LEFT JOIN price_list_versions v ON v.id = s.version_id
       LEFT JOIN customers c ON c.id = s.customer_id
       LEFT JOIN users u ON u.id = s.sent_by
       WHERE s.tenant_id = ?
       ORDER BY s.sent_at DESC
       LIMIT 200`,
      [tenantId],
    )) as Array<Record<string, unknown>>;
    return rows.map((row) => ({
      id: String(row.id),
      price_list_id: String(row.price_list_id),
      price_list_name: (row.price_list_name as string) ?? null,
      version_name: (row.version_name as string) ?? null,
      customer_id: (row.customer_id as string) ?? null,
      customer_name: (row.customer_name as string) || null,
      channel: row.channel as 'email' | 'download',
      formats: String(row.formats),
      to_email: (row.to_email as string) ?? null,
      subject: (row.subject as string) ?? null,
      status: row.status as 'sent' | 'failed',
      error_message: (row.error_message as string) ?? null,
      sent_by_name: (row.sent_by_name as string) || null,
      sent_at: String(row.sent_at),
    }));
  }

  /** Archivo con los precios en uso y el formato de la lista (o del cliente). Queda en la bitácora. */
  async download(
    tenantId: string,
    listId: string,
    format: 'pdf' | 'xlsx',
    customerId: string | null,
    userId: string | null,
  ): Promise<PriceListFile> {
    const customer = await this.formats.customerName(tenantId, customerId);
    const [exportData, layoutFor] = await Promise.all([
      this.exporter.loadCurrent(tenantId, listId),
      this.formats.resolver(tenantId, listId),
    ]);
    const file = await this.exporter.render(exportData, format, layoutFor(customerId).layout, customer);
    await this.logDownload(tenantId, exportData.version?.id ?? null, listId, format, userId);
    return file;
  }

  /** Registra una descarga (de los precios en uso o de una versión ya publicada). */
  async logDownload(
    tenantId: string,
    versionId: string | null,
    listId: string,
    format: string,
    userId: string | null,
  ): Promise<void> {
    await this.dataSource.query(
      `INSERT INTO price_list_version_sends (
         id, tenant_id, version_id, price_list_id, customer_id, channel, formats,
         to_email, subject, status, sent_by, sent_at
       ) VALUES (?, ?, ?, ?, NULL, 'download', ?, NULL, NULL, 'sent', ?, NOW())`,
      [randomUUID(), tenantId, versionId, listId, format, userId],
    );
  }

  async send(
    tenantId: string,
    listId: string,
    userId: string | null,
    dto: SendPriceListDto,
  ): Promise<SendResult> {
    const formats = [...new Set(dto.formats)];
    if (!formats.length) throw new BadRequestException('Elige PDF, Excel o ambos.');
    const recipients = dedupeRecipients(dto.recipients);
    if (!recipients.length) throw new BadRequestException('Agrega al menos un destinatario.');

    const transport = await this.resolveTransport(tenantId);
    const [exportData, layoutFor] = await Promise.all([
      this.exporter.loadCurrent(tenantId, listId),
      this.formats.resolver(tenantId, listId),
    ]);
    if (!exportData.rows.length) throw new BadRequestException('Esta lista no tiene productos activos con precio.');
    const versionId = exportData.version?.id ?? null;
    const validity = versionValidity(exportData.version);
    const subject = dto.subject?.trim() || `Lista de precios ${exportData.list.name} · ${validity}`;
    const customerNames = await this.customerNames(tenantId, recipients);
    // Cada cliente recibe el suyo: su formato y su nombre. Sin formato, el archivo es el mismo para todos.
    let standard: PriceListFile[] | null = null;
    // El formato propio de un cliente manda sobre lo elegido: pidió PDF o Excel.
    const kindsFor = (customerId: string | null): Array<'pdf' | 'xlsx'> => {
      const { layout, own } = layoutFor(customerId);
      return own && layout && layout.file !== 'both' ? [layout.file] : formats;
    };
    const filesFor = async (customerId: string | null, name: string): Promise<PriceListFile[]> => {
      const { layout } = layoutFor(customerId);
      if (!layout && standard) return standard;
      const files: PriceListFile[] = [];
      for (const format of kindsFor(customerId)) files.push(await this.exporter.render(exportData, format, layout, name));
      if (!layout) standard = files;
      return files;
    };

    const results: SendResult['results'] = [];
    for (const recipient of recipients) {
      const name = recipient.customer_id ? customerNames.get(recipient.customer_id) ?? '' : '';
      const html = buildEmailHtml({
        name,
        company: exportData.company.name,
        listName: exportData.list.name,
        versionName: exportData.version ? versionTitle(exportData.version) : '',
        validity,
        message: dto.message,
      });
      let status: 'sent' | 'failed' = 'sent';
      let error: string | null = null;
      try {
        const files = await filesFor(recipient.customer_id ?? null, name);
        await axios.post(
          'https://api.resend.com/emails',
          {
            from: transport.from,
            to: [recipient.email],
            subject,
            html,
            reply_to: transport.replyTo,
            attachments: files.map((file) => ({
              filename: file.filename,
              content: file.buffer.toString('base64'),
            })),
          },
          {
            headers: {
              Authorization: `Bearer ${transport.apiKey}`,
              'Content-Type': 'application/json',
            },
            timeout: 30000,
          },
        );
      } catch (err: unknown) {
        status = 'failed';
        error = remoteError(err);
      }
      await this.dataSource.query(
        `INSERT INTO price_list_version_sends (
           id, tenant_id, version_id, price_list_id, customer_id, channel, formats,
           to_email, subject, status, error_message, sent_by, sent_at
         ) VALUES (?, ?, ?, ?, ?, 'email', ?, ?, ?, ?, ?, ?, NOW())`,
        [
          randomUUID(),
          tenantId,
          versionId,
          listId,
          recipient.customer_id ?? null,
          kindsFor(recipient.customer_id ?? null).join(','),
          recipient.email,
          subject.slice(0, 255),
          status,
          error ? error.slice(0, 500) : null,
          userId,
        ],
      );
      results.push({ email: recipient.email, customer_id: recipient.customer_id ?? null, status, error });
    }

    return {
      sent: results.filter((row) => row.status === 'sent').length,
      failed: results.filter((row) => row.status === 'failed').length,
      results,
    };
  }

  private async resolveTransport(
    tenantId: string,
  ): Promise<{ from: string; apiKey: string; replyTo?: string }> {
    let config;
    try {
      config = await this.mailer.findActiveInternal(tenantId);
    } catch {
      throw new BadRequestException(
        'No hay una configuración de correo activa. Configúrala en Sistema → Correo.',
      );
    }
    const vendorConfig = this.mailer.decryptVendorConfig(config);
    if (config.vendor !== 'resend') {
      throw new BadRequestException(
        `El proveedor de correo "${config.vendor}" aún no está soportado para envío.`,
      );
    }
    const fromEmail = 'fromEmail' in vendorConfig ? vendorConfig.fromEmail : undefined;
    const apiKey = 'apiKey' in vendorConfig ? vendorConfig.apiKey : undefined;
    if (!fromEmail || !apiKey) {
      throw new BadRequestException('La configuración de correo activa está incompleta.');
    }
    const fromName = 'fromName' in vendorConfig ? vendorConfig.fromName : undefined;
    return {
      from: fromName ? `${fromName} <${fromEmail}>` : fromEmail,
      apiKey,
      replyTo: 'replyTo' in vendorConfig ? vendorConfig.replyTo : undefined,
    };
  }

  private async customerNames(
    tenantId: string,
    recipients: Array<{ customer_id?: string }>,
  ): Promise<Map<string, string>> {
    const ids = recipients.map((row) => row.customer_id).filter((id): id is string => !!id);
    if (!ids.length) return new Map();
    const rows: Array<{ id: number; name: string | null; lastname: string | null }> =
      await this.dataSource.query(
        `SELECT id, name, lastname FROM customers WHERE tenant_id = ? AND id IN (?)`,
        [tenantId, ids],
      );
    return new Map(
      rows.map((row) => [String(row.id), [row.name, row.lastname].filter(Boolean).join(' ').trim()]),
    );
  }
}

type CustomerRow = {
  id: number;
  name: string | null;
  lastname: string | null;
  email: string | null;
  additional_email: string | null;
  last_sent_at: string | null;
  format_file: FormatFile | null;
};

const RECIPIENT_SQL = `c.id, c.name, c.lastname, c.email, c.additional_email,
              (SELECT MAX(s.sent_at) FROM price_list_version_sends s
                WHERE s.tenant_id = ? AND s.price_list_id = ? AND s.customer_id = c.id
                  AND s.channel = 'email' AND s.status = 'sent') AS last_sent_at,
              (SELECT JSON_UNQUOTE(JSON_EXTRACT(f.layout, '$.file')) FROM price_list_formats f
                WHERE f.tenant_id = c.tenant_id AND f.price_list_id = ? AND f.customer_id = c.id) AS format_file`;

/** ¿Lo que se mandó lleva los precios en uso? Sin versión publicada no se puede saber. */
function isCurrent(sentAt: string | null, version: CurrentVersion | null): boolean {
  // La conexión da las fechas como texto AAAA-MM-DD HH:mm:ss: se comparan tal cual.
  return !!sentAt && !!version?.published_at && String(sentAt) >= String(version.published_at);
}

function toRecipient(row: CustomerRow, assigned: boolean, version: CurrentVersion | null): RecipientView {
  return {
    customer_id: String(row.id),
    name: [row.name, row.lastname].filter(Boolean).join(' ').trim() || 'Sin nombre',
    email: row.email?.trim() || null,
    additional_email: row.additional_email?.trim() || null,
    assigned,
    last_sent_at: row.last_sent_at ? String(row.last_sent_at) : null,
    is_current: isCurrent(row.last_sent_at, version),
    format_file: row.format_file ?? null,
  };
}

function dedupeRecipients(
  recipients: Array<{ customer_id?: string; email: string }>,
): Array<{ customer_id?: string; email: string }> {
  const seen = new Set<string>();
  const out: Array<{ customer_id?: string; email: string }> = [];
  for (const recipient of recipients) {
    const email = recipient.email.trim().toLowerCase();
    if (!email || seen.has(email)) continue;
    seen.add(email);
    out.push({ customer_id: recipient.customer_id, email });
  }
  return out;
}

function remoteError(err: unknown): string {
  const anyErr = err as { response?: { data?: { message?: string; error?: string } }; message?: string };
  const remote = anyErr?.response?.data?.message || anyErr?.response?.data?.error || anyErr?.message;
  return typeof remote === 'string' && remote ? remote : 'No se pudo enviar el correo';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildEmailHtml(input: {
  name: string;
  company: string;
  listName: string;
  versionName: string;
  validity: string;
  message?: string;
}): string {
  const greeting = input.name ? `Hola ${escapeHtml(input.name)},` : 'Hola,';
  const body = escapeHtml(
    input.message?.trim() ||
      `Te compartimos nuestra lista de precios vigente. Cualquier duda o pedido estamos a tus órdenes.`,
  ).replace(/\n/g, '<br/>');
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
            ${
              input.versionName
                ? `<tr>
              <td style="padding:10px 14px;font-size:12px;color:#64748b;">Versión</td>
              <td style="padding:10px 14px;font-size:13px;color:#0f172a;font-weight:bold;text-align:right;">${escapeHtml(input.versionName)}</td>
            </tr>`
                : ''
            }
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
