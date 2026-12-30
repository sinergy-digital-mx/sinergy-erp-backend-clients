import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import { S3Service } from '../../../common/services/s3.service';
import type { AgentCaller, AgentHistoryItem } from '../../ai/agent.types';
import { AgentLoopService } from '../../ai/services/agent-loop.service';
import { AiClientService, AiContentBlock } from '../../ai/services/ai-client.service';
import { FORMAT_SCHEMA, FORMAT_SYSTEM } from '../utils/price-list-format.prompts';
import { DEFAULT_LAYOUT, PriceListDocument, PriceListLayout, normalizeLayout } from '../utils/price-list-layout.util';
import { SampleFile, sampleToContent } from '../utils/price-list-sample.util';
import { PriceListExportData, PriceListExportService, PriceListFile } from './price-list-export.service';

export interface PriceListFormatView {
  customer_id: string | null;
  customer_name: string | null;
  layout: PriceListLayout;
  instructions: string | null;
  sample_name: string | null;
  updated_at: Date;
  updated_by_name: string | null;
}

interface FormatRow {
  id: string;
  price_list_id: string;
  customer_id: string;
  customer_name: string | null;
  layout: unknown;
  instructions: string | null;
  sample_key: string | null;
  sample_name: string | null;
  sample_mime: string | null;
  updated_at: Date;
  updated_by_name: string | null;
}

const PREVIEW_ROWS = 40;
const MAX_FILES = 3;

/** Formato de cada lista: general o para un cliente. Se define hablando con la IA o con un archivo de ejemplo. */
@Injectable()
export class PriceListFormatService {
  private readonly logger = new Logger(PriceListFormatService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly exporter: PriceListExportService,
    private readonly ai: AiClientService,
    private readonly loop: AgentLoopService,
    private readonly s3: S3Service,
  ) {}

  async list(tenantId: string, listId: string): Promise<PriceListFormatView[]> {
    return (await this.rows(tenantId, listId)).map((row) => ({
      customer_id: row.customer_id || null,
      customer_name: row.customer_name,
      layout: normalizeLayout(parseJson(row.layout)),
      instructions: row.instructions,
      sample_name: row.sample_name,
      updated_at: row.updated_at,
      updated_by_name: row.updated_by_name,
    }));
  }

  /** Formato que le toca a un cliente: el suyo (`own`), el general de la lista o ninguno (el estándar). */
  async resolver(
    tenantId: string,
    listId: string,
  ): Promise<(customerId?: string | null) => { layout: PriceListLayout | null; own: boolean }> {
    const layouts = new Map(
      (await this.rows(tenantId, listId)).map((row) => [row.customer_id, normalizeLayout(parseJson(row.layout))]),
    );
    return (customerId) => {
      const own = customerId ? layouts.get(customerId) : undefined;
      return { layout: own ?? layouts.get('') ?? null, own: !!own };
    };
  }

  /** Un mensaje a la IA. Regresa el formato propuesto y su vista previa; no guarda nada. */
  async turn(
    caller: AgentCaller,
    listId: string,
    input: {
      message: string;
      history: AgentHistoryItem[];
      layout: unknown;
      customerId: string | null;
      files: Express.Multer.File[];
    },
  ): Promise<{ reply: string; layout: PriceListLayout; preview: PriceListDocument }> {
    await this.loop.ensureEnabled(caller.tenantId);
    const message = input.message.trim();
    if (!message && !input.files.length) throw new BadRequestException('Escribe cómo la quieres o adjunta un ejemplo.');
    if (input.files.length > MAX_FILES) throw new BadRequestException(`Adjunta máximo ${MAX_FILES} archivos.`);
    const customer = await this.customerName(caller.tenantId, input.customerId);
    const data = await this.exporter.loadCurrent(caller.tenantId, listId, false);
    const current = input.layout ? normalizeLayout(input.layout) : DEFAULT_LAYOUT;

    const samples: SampleFile[] = input.files.map((file) => ({
      name: file.originalname || 'ejemplo',
      mime: file.mimetype || '',
      buffer: file.buffer,
    }));
    if (!samples.length) {
      const saved = await this.savedSample(caller.tenantId, listId, input.customerId);
      if (saved) samples.push(saved);
    }
    const content: AiContentBlock[] = [];
    for (const sample of samples) content.push(await sampleToContent(sample));
    content.push({ type: 'text', text: this.turnText(data, current, customer, input.history, message, samples.length > 0) });

    const response = await this.ai.structured<{ reply: string; layout: Record<string, unknown> }>(caller.tenantId, {
      system: FORMAT_SYSTEM,
      content,
      schema: FORMAT_SCHEMA,
      effort: 'medium',
      // Una lista con el orden del cliente repite cientos de códigos.
      maxTokens: 24_000,
      timeoutMs: 240_000,
      refusalMessage: 'La IA no pudo atender esta solicitud. Descríbela de otra forma.',
    });
    const proposed = response.layout ?? {};
    const layout = normalizeLayout(proposed.items_action === 'keep' ? { ...proposed, items: current.items } : proposed);
    return {
      reply: String(response.reply ?? '').trim() || 'Listo. Revisa la vista previa.',
      layout,
      preview: trimPreview(this.exporter.document(data, layout, customer)),
    };
  }

  async preview(
    tenantId: string,
    listId: string,
    layout: unknown,
    customerId: string | null,
  ): Promise<{ layout: PriceListLayout; preview: PriceListDocument }> {
    const customer = await this.customerName(tenantId, customerId);
    const data = await this.exporter.loadCurrent(tenantId, listId, false);
    const normalized = layout ? normalizeLayout(layout) : DEFAULT_LAYOUT;
    return { layout: normalized, preview: trimPreview(this.exporter.document(data, normalized, customer)) };
  }

  /** Archivo de prueba con un formato que aún no se guarda. */
  async render(
    tenantId: string,
    listId: string,
    layout: unknown,
    format: 'pdf' | 'xlsx',
    customerId: string | null,
  ): Promise<PriceListFile> {
    const customer = await this.customerName(tenantId, customerId);
    const data = await this.exporter.loadCurrent(tenantId, listId);
    return this.exporter.render(data, format, normalizeLayout(layout), customer);
  }

  async save(
    caller: AgentCaller,
    listId: string,
    input: { layout: unknown; instructions: string; customerId: string | null; sample: Express.Multer.File | null },
  ): Promise<PriceListFormatView[]> {
    const { tenantId, userId } = caller;
    await this.exporter.requireList(tenantId, listId);
    await this.customerName(tenantId, input.customerId);
    if (!input.layout) throw new BadRequestException('Falta el formato.');
    const layout = normalizeLayout(input.layout);
    const customerId = input.customerId ?? '';
    const previous = (await this.rows(tenantId, listId)).find((row) => row.customer_id === customerId);

    let sample: Pick<FormatRow, 'sample_key' | 'sample_name' | 'sample_mime'> = {
      sample_key: previous?.sample_key ?? null,
      sample_name: previous?.sample_name ?? null,
      sample_mime: previous?.sample_mime ?? null,
    };
    if (input.sample) {
      const { originalname, mimetype, buffer } = input.sample;
      // Lo que la IA no puede leer no se guarda como ejemplo.
      await sampleToContent({ name: originalname, mime: mimetype, buffer });
      sample = {
        sample_key: await this.s3.uploadEntityFile(tenantId, 'price_lists', listId, 'format_sample', buffer, originalname, mimetype),
        sample_name: originalname.slice(0, 255),
        sample_mime: mimetype.slice(0, 120),
      };
    }
    await this.dataSource.query(
      `INSERT INTO price_list_formats
         (id, tenant_id, price_list_id, customer_id, layout, instructions, sample_key, sample_name, sample_mime, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         layout = VALUES(layout), instructions = VALUES(instructions), sample_key = VALUES(sample_key),
         sample_name = VALUES(sample_name), sample_mime = VALUES(sample_mime), updated_by = VALUES(updated_by),
         updated_at = NOW()`,
      [
        randomUUID(),
        tenantId,
        listId,
        customerId,
        JSON.stringify(layout),
        input.instructions.trim().slice(0, 8000) || previous?.instructions || null,
        sample.sample_key,
        sample.sample_name,
        sample.sample_mime,
        userId,
      ],
    );
    if (previous?.sample_key && previous.sample_key !== sample.sample_key) await this.dropSample(previous.sample_key);
    return this.list(tenantId, listId);
  }

  /** Regresa la lista (o el cliente) al formato normal. */
  async remove(tenantId: string, listId: string, customerId: string | null): Promise<PriceListFormatView[]> {
    const row = (await this.rows(tenantId, listId)).find((item) => item.customer_id === (customerId ?? ''));
    if (!row) throw new NotFoundException('Ese formato ya no existe.');
    await this.dataSource.query(`DELETE FROM price_list_formats WHERE id = ? AND tenant_id = ?`, [row.id, tenantId]);
    if (row.sample_key) await this.dropSample(row.sample_key);
    return this.list(tenantId, listId);
  }

  /** Nombre del cliente; falla si no es de la organización. */
  async customerName(tenantId: string, customerId: string | null | undefined): Promise<string> {
    if (!customerId) return '';
    const [row]: Array<{ name: string }> = await this.dataSource.query(
      `SELECT TRIM(CONCAT_WS(' ', name, lastname)) AS name FROM customers WHERE id = ? AND tenant_id = ?`,
      [customerId, tenantId],
    );
    if (!row) throw new NotFoundException('Cliente no encontrado.');
    return row.name;
  }

  private rows(tenantId: string, listId: string): Promise<FormatRow[]> {
    return this.dataSource.query(
      `SELECT f.id, f.price_list_id, f.customer_id, f.layout, f.instructions, f.sample_key, f.sample_name, f.sample_mime,
              f.updated_at, NULLIF(TRIM(CONCAT_WS(' ', c.name, c.lastname)), '') AS customer_name,
              NULLIF(TRIM(CONCAT_WS(' ', u.first_name, u.last_name)), '') AS updated_by_name
       FROM price_list_formats f
       LEFT JOIN customers c ON c.id = f.customer_id AND c.tenant_id = f.tenant_id
       LEFT JOIN users u ON u.id = f.updated_by
       WHERE f.tenant_id = ? AND f.price_list_id = ?
       ORDER BY (f.customer_id = '') DESC, customer_name`,
      [tenantId, listId],
    );
  }

  /** Ejemplo guardado: el del cliente o, si no tiene, el de la lista. */
  private async savedSample(tenantId: string, listId: string, customerId: string | null): Promise<SampleFile | null> {
    const rows = await this.rows(tenantId, listId);
    const row = [customerId ?? '', ''].map((id) => rows.find((item) => item.customer_id === id && item.sample_key)).find(Boolean);
    if (!row?.sample_key) return null;
    try {
      return {
        name: row.sample_name ?? 'ejemplo',
        mime: row.sample_mime ?? '',
        buffer: await this.s3.getFileBuffer(row.sample_key),
      };
    } catch (error) {
      this.logger.warn(`No se pudo leer el ejemplo de la lista ${listId}: ${(error as Error)?.message}`);
      return null;
    }
  }

  private async dropSample(key: string): Promise<void> {
    try {
      await this.s3.deleteFile(key);
    } catch (error) {
      this.logger.warn(`No se pudo borrar el ejemplo ${key}: ${(error as Error)?.message}`);
    }
  }

  private turnText(
    data: PriceListExportData,
    current: PriceListLayout,
    customer: string,
    history: AgentHistoryItem[],
    message: string,
    hasSample: boolean,
  ): string {
    const products = new Map<string, { code: string; name: string; category: string; units: string[] }>();
    for (const row of data.rows) {
      const product = products.get(row.product_id) ?? { code: row.code, name: row.name, category: row.category, units: [] };
      product.units.push(row.uom);
      products.set(row.product_id, product);
    }
    const talk = history
      .slice(-12)
      .map((item) => `${item.role === 'assistant' ? 'IA' : 'Usuario'}: ${String(item.text ?? '').slice(0, 1500)}`)
      .join('\n');
    return [
      `Lista: ${data.list.name}. Empresa: ${data.company.name}. ${customer ? `Formato para el cliente ${customer}.` : 'Formato general de la lista.'}`,
      `Impuestos: ${data.has_taxes ? 'hay productos con IVA o IEPS' : 'ningún producto lleva impuestos'}.`,
      `Unidades: ${[...new Set(data.rows.map((row) => row.uom))].join(', ') || 'sin productos'}.`,
      `Productos (código | nombre | categoría | unidades):\n${[...products.values()]
        .map((item) => `${item.code} | ${item.name} | ${item.category} | ${item.units.join(', ')}`)
        .join('\n')}`,
      `Formato actual:\n${JSON.stringify(current)}`,
      ...(talk ? [`Conversación anterior:\n${talk}`] : []),
      ...(hasSample ? ['Arriba va el archivo de ejemplo del usuario.'] : []),
      `Mensaje nuevo: ${message.slice(0, 4000) || 'Hazla igual al ejemplo adjunto.'}`,
    ].join('\n\n');
  }
}

/** La pantalla solo pinta el inicio; el archivo completo se descarga. */
function trimPreview(document: PriceListDocument): PriceListDocument {
  let left = PREVIEW_ROWS;
  const groups: PriceListDocument['groups'] = [];
  for (const group of document.groups) {
    if (left <= 0) break;
    groups.push({ ...group, rows: group.rows.slice(0, left) });
    left -= group.rows.length;
  }
  return { ...document, groups };
}

function parseJson(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}
