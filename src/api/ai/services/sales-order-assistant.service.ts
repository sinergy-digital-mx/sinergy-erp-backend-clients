import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import * as XLSX from 'xlsx';
import { AiClientService, AiContentBlock, AiImageMediaType } from './ai-client.service';
import { ProductVocabulary, correctProductSearch, loadProductVocabulary } from '../../products/utils/product-search-correction.util';
import { similarCustomers } from '../utils/customer-match.util';
import { matchScore, obviousMatch, refKey, searchTokens } from '../utils/order-match.util';
import {
  ASSISTANT_EXTRACT_SCHEMA,
  ASSISTANT_RESOLVE_SCHEMA,
  ASSISTANT_SYSTEM,
  ASSISTANT_RESOLVE_SYSTEM,
} from '../utils/sales-order-assistant.prompts';

const ALLOWED_TYPES: AiImageMediaType[] = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_SHEET_BYTES = 5 * 1024 * 1024;
/** Texto máximo por hoja de cálculo (lo demás se corta y se avisa). */
const MAX_SHEET_CHARS = 60000;
const MAX_IMAGES = 6;
const SHEET_EXTENSIONS = /\.(xlsx|xlsm|xls|csv|ods)$/i;
const MAX_OPTIONS = 5;
/** Lo que admite el campo Notas del borrador. */
const MAX_NOTES = 500;
const MAX_LINES = 120;

export interface AssistantHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

export interface AssistantDraftLine {
  ref: string;
  quantity: number | null;
  unit: string | null;
  note?: string | null;
  /** Producto que ya eligió el usuario para esta referencia. */
  product_id?: string | null;
}

export interface AssistantTurnInput {
  message: string;
  history: AssistantHistoryItem[];
  lines: AssistantDraftLine[];
  customer_id: string | null;
  /** Sucursal elegida en el borrador: el stock se cuenta en sus almacenes. */
  billing_branch_id?: string | null;
  /** Notas generales que ya tiene el borrador. */
  notes?: string | null;
}

export interface AssistantProduct {
  id: string;
  name: string;
  sku: string | null;
  score?: number;
  /** Existencia disponible (en la sucursal si se indicó; si no, en todos los almacenes). */
  stock?: number;
  /** Unidad de la existencia (p. ej. "Kilo"). */
  stock_uom?: string | null;
}

export interface AssistantProductUnit {
  product_id: string;
  name: string;
  /** Tiene precio en la lista asignada al cliente. */
  in_list: boolean;
}

export interface AssistantCustomer {
  id: string;
  /** Nombre del cliente (nombre y apellido); si no tiene, la empresa. */
  name: string;
  /** Empresa o razón social, si es distinta del nombre. */
  detail: string | null;
}

export interface AssistantLine {
  ref: string;
  quantity: number | null;
  unit: string | null;
  note: string | null;
  status: 'found' | 'ambiguous' | 'not_found';
  /** De dónde salió el producto: lo eligió el usuario, se aprendió de otra orden o lo propuso la IA. */
  source: 'user' | 'learned' | 'catalog' | 'ai' | null;
  product: AssistantProduct | null;
  options: AssistantProduct[];
}

export interface AssistantTurnResult {
  reply: string;
  customer: {
    status: 'found' | 'ambiguous' | 'not_found' | 'missing';
    hint: string | null;
    selected: AssistantCustomer | null;
    options: AssistantCustomer[];
  };
  lines: AssistantLine[];
  /** Fecha de entrega que pidió el usuario ("para mañana"), AAAA-MM-DD; null si no la dijo. */
  delivery_date: string | null;
  /** Hora de entrega que pidió el usuario ("a las 10 AM"), HH:mm; null si no la dijo. */
  delivery_time: string | null;
  /** Notas generales de la orden; null si no hay. */
  notes: string | null;
}

interface ExtractResult {
  reply: string;
  customer_hint: string | null;
  delivery_date?: string | null;
  delivery_time?: string | null;
  notes?: string | null;
  lines: { ref: string; quantity: number | null; unit: string | null; note: string | null }[];
}

interface ResolveResult {
  decisions: { index: number; choice: number | null; ambiguous: boolean }[];
}

interface ProductRow {
  id: string;
  name: string;
  sku: string | null;
  external_sku: string | null;
}

/**
 * Crear orden de venta con IA (chat): la IA lee el mensaje y las capturas, arma los renglones,
 * y aquí se buscan en el catálogo. Lo obvio se resuelve solo; lo dudoso lo desempata la IA o
 * queda con opciones para que el usuario elija. Lo que el usuario confirma se recuerda por cliente.
 */
@Injectable()
export class SalesOrderAssistantService {
  constructor(
    private readonly ai: AiClientService,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  async turn(tenantId: string, input: AssistantTurnInput, files: Express.Multer.File[] = []): Promise<AssistantTurnResult> {
    const attachments = this.readAttachments(files);
    if (!input.message.trim() && !attachments.length) {
      throw new BadRequestException('Escribe qué necesitas o sube una captura, PDF o Excel del pedido.');
    }

    const customer = input.customer_id ? await this.loadCustomer(tenantId, input.customer_id) : null;
    const extracted = await this.ai.structured<ExtractResult>(tenantId, {
      system: ASSISTANT_SYSTEM,
      content: [
        ...attachments,
        { type: 'text', text: this.turnText(input, customer) },
      ],
      schema: ASSISTANT_EXTRACT_SCHEMA,
      maxTokens: 16000,
      refusalMessage: 'La IA no pudo leer este pedido. Intenta con otra captura o escríbelo.',
    });

    const rawLines = (Array.isArray(extracted?.lines) ? extracted.lines : [])
      .filter((line) => String(line?.ref ?? '').trim())
      .slice(0, MAX_LINES);

    const customerResult = customer
      ? { status: 'found' as const, hint: null, selected: customer, options: [] }
      : await this.resolveCustomer(tenantId, extracted?.customer_hint ?? null);
    const customerId = customerResult.status === 'found' ? customerResult.selected?.id ?? null : null;

    const lines = await this.resolveLines(tenantId, customerId, rawLines, input.lines);
    await this.attachStock(
      tenantId,
      input.billing_branch_id ?? null,
      lines.flatMap((line) => [line.product, ...line.options]).filter((p): p is AssistantProduct => !!p),
    );
    const date = String(extracted?.delivery_date ?? '').trim();
    return {
      reply: String(extracted?.reply ?? '').trim() || 'Listo, revisa la tabla.',
      customer: customerResult,
      lines,
      delivery_date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
      delivery_time: normalizeDeliveryTime(extracted?.delivery_time),
      notes: String(extracted?.notes ?? '').trim().slice(0, MAX_NOTES) || null,
    };
  }

  /** Recuerda por cliente qué producto es cada referencia confirmada. */
  async learn(tenantId: string, customerId: string | null, items: { ref: string; product_id: string }[]): Promise<{ saved: number }> {
    const clean = items
      .map((item) => ({ key: refKey(item.ref), ref: String(item.ref ?? '').trim().slice(0, 255), product_id: String(item.product_id ?? '') }))
      .filter((item) => item.key && item.product_id);
    if (!clean.length) return { saved: 0 };
    const ids = Array.from(new Set(clean.map((item) => item.product_id)));
    const valid: { id: string }[] = await this.dataSource.query(
      `SELECT id FROM products WHERE tenant_id = ? AND id IN (?)`,
      [tenantId, ids],
    );
    const validIds = new Set(valid.map((row) => row.id));
    let saved = 0;
    for (const item of clean) {
      if (!validIds.has(item.product_id)) continue;
      await this.dataSource.query(
        `INSERT INTO ai_order_aliases (id, tenant_id, customer_id, ref_key, ref_text, product_id, uses)
         VALUES (?, ?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE product_id = VALUES(product_id), ref_text = VALUES(ref_text), uses = uses + 1`,
        [randomUUID(), tenantId, customerId ?? '', item.key, item.ref, item.product_id],
      );
      saved += 1;
    }
    return { saved };
  }

  /** Búsqueda manual de productos para la tabla (cuando la IA no lo encontró). */
  async searchProducts(tenantId: string, search: string, branchId: string | null = null): Promise<AssistantProduct[]> {
    const term = String(search ?? '').trim();
    if (term.length < 2) return [];
    const rows = await this.findProductRows(tenantId, term, 60);
    const products: AssistantProduct[] = rows
      .map((row) => ({ row, score: matchScore(term, row) }))
      .sort((a, b) => b.score - a.score || a.row.name.localeCompare(b.row.name, 'es'))
      .slice(0, 20)
      .map(({ row, score }) => ({ id: row.id, name: row.name, sku: row.sku, score }));
    await this.attachStock(tenantId, branchId, products);
    return products;
  }

  /** Unidades de cada producto, la base primero, y cuáles tienen precio en la lista asignada al cliente. */
  async customerUnits(tenantId: string, customerId: string, productIds: string[]): Promise<AssistantProductUnit[]> {
    const ids = Array.from(new Set(productIds));
    if (!ids.length) return [];
    const rows: { product_id: string; name: string; in_list: number | string }[] = await this.dataSource.query(
      `SELECT pu.product_id, u.name,
              EXISTS (
                SELECT 1 FROM product_prices pp
                JOIN product_price_lists pl ON pl.id = pp.price_list_id AND pl.tenant_id = p.tenant_id AND pl.is_active = 1
                JOIN customer_price_lists cpl ON cpl.price_list_id = pl.id AND cpl.tenant_id = p.tenant_id AND cpl.customer_id = ?
                WHERE pp.product_uom_id = pu.id AND pp.price > 0
              ) AS in_list
       FROM product_uoms pu
       JOIN products p ON p.id = pu.product_id
       JOIN uom_catalog u ON u.id = pu.uom_catalog_id
       WHERE p.tenant_id = ? AND pu.product_id IN (?)
       ORDER BY pu.is_base DESC, pu.factor`,
      [customerId, tenantId, ids],
    );
    return rows.map((row) => ({ product_id: row.product_id, name: row.name, in_list: Number(row.in_list) === 1 }));
  }

  /** Pone la existencia disponible a cada producto (suma de lotes; por sucursal si se indica). */
  private async attachStock(tenantId: string, branchId: string | null, products: AssistantProduct[]): Promise<void> {
    const ids = Array.from(new Set(products.map((p) => p.id)));
    if (!ids.length) return;
    const rows: { product_id: string; qty: string; uom: string | null }[] = await this.dataSource.query(
      `SELECT b.product_id, COALESCE(SUM(b.available_quantity), 0) AS qty, MAX(u.name) AS uom
       FROM inv_s_batches b
       JOIN warehouses w ON w.id = b.warehouse_id
       LEFT JOIN uom_catalog u ON u.id = b.uom_id
       WHERE b.tenant_id = ? AND b.product_id IN (?) ${branchId ? 'AND w.billing_branch_id = ?' : ''}
       GROUP BY b.product_id`,
      branchId ? [tenantId, ids, branchId] : [tenantId, ids],
    );
    const byId = new Map(rows.map((row) => [row.product_id, row]));
    for (const product of products) {
      const row = byId.get(product.id);
      product.stock = row ? Math.max(0, Number(row.qty) || 0) : 0;
      product.stock_uom = row?.uom ?? null;
    }
  }

  // ---------- Clientes ----------

  private async loadCustomer(tenantId: string, customerId: string): Promise<AssistantCustomer> {
    const rows = await this.dataSource.query(
      `SELECT id, name, lastname, company_name, fiscal_razon_social FROM customers WHERE tenant_id = ? AND id = ? LIMIT 1`,
      [tenantId, customerId],
    );
    if (!rows.length) throw new NotFoundException('Cliente no encontrado');
    return toCustomer(rows[0]);
  }

  private async resolveCustomer(tenantId: string, hint: string | null): Promise<AssistantTurnResult['customer']> {
    const text = String(hint ?? '').trim();
    if (!text) return { status: 'missing', hint: null, selected: null, options: [] };
    const tokens = searchTokens(text).slice(0, 4);
    if (!tokens.length) return { status: 'not_found', hint: text, selected: null, options: [] };
    const likes = tokens.map(() => `(name LIKE ? OR lastname LIKE ? OR company_name LIKE ? OR fiscal_razon_social LIKE ?)`);
    const params = tokens.flatMap((token) => Array(4).fill(`%${token}%`));
    const rows = await this.dataSource.query(
      `SELECT id, name, lastname, company_name, fiscal_razon_social FROM customers
       WHERE tenant_id = ? AND (${likes.join(' OR ')}) LIMIT 60`,
      [tenantId, ...params],
    );
    const scored = rows
      .map((row) => {
        const customer = toCustomer(row);
        // Primero el nombre del cliente; la empresa y la razón social también cuentan.
        const fullName = [row.name, row.lastname].map((part) => String(part ?? '').trim()).filter(Boolean).join(' ');
        const score = Math.max(
          compactScore(text, fullName),
          compactScore(text, String(row.name ?? '')),
          matchScore(text, { name: fullName }),
          matchScore(text, { name: String(row.name ?? '') }),
          matchScore(text, { name: String(row.company_name ?? '') }) * 0.95,
          matchScore(text, { name: String(row.fiscal_razon_social ?? '') }) * 0.9,
        );
        return { customer, score };
      })
      .filter((item) => item.score >= 0.34)
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_OPTIONS);
    const decision = obviousMatch(scored.map((item) => item.score));
    if (decision === 'found') return { status: 'found', hint: text, selected: scored[0].customer, options: [] };
    if (!scored.length) {
      // Nombre mal escrito o pegado: se proponen los parecidos y elige el usuario.
      const all = await this.dataSource.query(
        `SELECT id, name, lastname, company_name, fiscal_razon_social FROM customers WHERE tenant_id = ?`,
        [tenantId],
      );
      const options = similarCustomers(text, all, MAX_OPTIONS).map(toCustomer);
      return { status: options.length ? 'ambiguous' : 'not_found', hint: text, selected: null, options };
    }
    return { status: 'ambiguous', hint: text, selected: null, options: scored.map((item) => item.customer) };
  }

  // ---------- Productos ----------

  private async resolveLines(
    tenantId: string,
    customerId: string | null,
    rawLines: ExtractResult['lines'],
    previous: AssistantDraftLine[],
  ): Promise<AssistantLine[]> {
    const chosen = new Map<string, string>();
    for (const line of previous ?? []) {
      if (line?.product_id && line.ref) chosen.set(refKey(line.ref), String(line.product_id));
    }
    const keys = rawLines.map((line) => refKey(line.ref));
    const aliases = await this.loadAliases(tenantId, customerId, keys);
    const fixedIds = Array.from(new Set([...keys.map((key) => chosen.get(key) ?? aliases.get(key)).filter(Boolean)])) as string[];
    const fixedProducts = await this.loadProducts(tenantId, fixedIds);

    const lines: AssistantLine[] = [];
    const pending: { index: number; candidates: AssistantProduct[] }[] = [];
    let vocabulary: ProductVocabulary | null = null;

    for (const [index, raw] of rawLines.entries()) {
      const base = {
        ref: String(raw.ref).trim().slice(0, 255),
        quantity: typeof raw.quantity === 'number' && Number.isFinite(raw.quantity) ? raw.quantity : null,
        unit: raw.unit ? String(raw.unit).trim().slice(0, 40) : null,
        note: raw.note ? String(raw.note).trim().slice(0, 300) : null,
      };
      const key = keys[index];
      const userPick = chosen.get(key);
      const learned = aliases.get(key);
      const fixedId = userPick ?? learned;
      const fixed = fixedId ? fixedProducts.get(fixedId) : undefined;
      if (fixed) {
        lines.push({ ...base, status: 'found', source: userPick ? 'user' : 'learned', product: fixed, options: [] });
        continue;
      }

      vocabulary ??= await loadProductVocabulary((sql, params) => this.dataSource.query(sql, params), tenantId);
      // «papa ruset» se busca como «papa russet»; al usuario se le sigue mostrando lo que escribió.
      const text = correctProductSearch(base.ref, vocabulary) ?? base.ref;
      const rows = await this.findProductRows(tenantId, text, 80);
      const candidates = rows
        .map((row) => ({ id: row.id, name: row.name, sku: row.sku, score: matchScore(text, row) }))
        .filter((item) => item.score >= 0.34)
        .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'es'))
        .slice(0, MAX_OPTIONS);
      const decision = obviousMatch(candidates.map((item) => item.score));
      if (decision === 'found') {
        lines.push({ ...base, status: 'found', source: 'catalog', product: candidates[0], options: candidates.slice(1) });
      } else if (decision === 'not_found') {
        lines.push({ ...base, status: 'not_found', source: null, product: null, options: [] });
      } else {
        lines.push({ ...base, status: 'ambiguous', source: null, product: null, options: candidates });
        pending.push({ index: lines.length - 1, candidates });
      }
    }

    if (pending.length) await this.breakTies(tenantId, lines, pending);
    return lines;
  }

  /** La IA desempata entre candidatos parecidos; si sigue la duda, quedan como opciones. */
  private async breakTies(
    tenantId: string,
    lines: AssistantLine[],
    pending: { index: number; candidates: AssistantProduct[] }[],
  ): Promise<void> {
    const listing = pending
      .map((item, position) => {
        const options = item.candidates.map((candidate, i) => `   ${i + 1}. ${candidate.name}${candidate.sku ? ` [${candidate.sku}]` : ''}`).join('\n');
        const line = lines[item.index];
        return `#${position} Pedido: "${line.ref}"${line.unit ? ` (${line.unit})` : ''}\n${options}`;
      })
      .join('\n\n');
    let result: ResolveResult | null = null;
    try {
      result = await this.ai.structured<ResolveResult>(tenantId, {
        system: ASSISTANT_RESOLVE_SYSTEM,
        content: [{ type: 'text', text: listing }],
        schema: ASSISTANT_RESOLVE_SCHEMA,
        maxTokens: 4000,
      });
    } catch {
      return; // Sin desempate: quedan con opciones para el usuario.
    }
    for (const decision of result?.decisions ?? []) {
      const item = pending[decision.index];
      if (!item) continue;
      const line = lines[item.index];
      const choice = decision.choice != null ? item.candidates[decision.choice - 1] : undefined;
      if (choice && !decision.ambiguous) {
        line.status = 'found';
        line.source = 'ai';
        line.product = choice;
        line.options = item.candidates.filter((candidate) => candidate.id !== choice.id);
      } else if (choice) {
        // Dudosa: la sugerida va primero.
        line.options = [choice, ...item.candidates.filter((candidate) => candidate.id !== choice.id)];
      } else if (!decision.ambiguous) {
        line.status = 'not_found';
      }
    }
  }

  private async findProductRows(tenantId: string, ref: string, limit: number): Promise<ProductRow[]> {
    const raw = String(ref ?? '').trim();
    const tokens = searchTokens(raw)
      .map((token) => (token.length > 4 && token.endsWith('s') ? token.slice(0, -1) : token))
      .slice(0, 5);
    const conditions = ['sku = ?', 'external_sku = ?', ...tokens.map(() => 'name LIKE ?')];
    const likes = tokens.map((token) => `%${token}%`);
    // Los que tienen más palabras del pedido van primero: hay muchas «papa» y el límite las cortaba.
    const matched = tokens.length ? `(${tokens.map(() => '(name LIKE ?)').join(' + ')}) DESC, ` : '';
    return this.dataSource.query(
      `SELECT id, name, sku, external_sku FROM products
       WHERE tenant_id = ? AND is_active = 1 AND (${conditions.join(' OR ')})
       ORDER BY ${matched}name LIMIT ${Number(limit) || 40}`,
      [tenantId, raw, raw, ...likes, ...likes],
    );
  }

  private async loadProducts(tenantId: string, ids: string[]): Promise<Map<string, AssistantProduct>> {
    if (!ids.length) return new Map();
    const rows: ProductRow[] = await this.dataSource.query(
      `SELECT id, name, sku, external_sku FROM products WHERE tenant_id = ? AND is_active = 1 AND id IN (?)`,
      [tenantId, ids],
    );
    return new Map(rows.map((row) => [row.id, { id: row.id, name: row.name, sku: row.sku }]));
  }

  private async loadAliases(tenantId: string, customerId: string | null, keys: string[]): Promise<Map<string, string>> {
    const unique = Array.from(new Set(keys.filter(Boolean)));
    if (!unique.length) return new Map();
    // Primero lo aprendido de este cliente; si no, lo general de la empresa (customer_id vacío).
    const rows: { ref_key: string; product_id: string; customer_id: string }[] = await this.dataSource.query(
      `SELECT ref_key, product_id, customer_id FROM ai_order_aliases
       WHERE tenant_id = ? AND customer_id IN (?) AND ref_key IN (?)`,
      [tenantId, customerId ? [customerId, ''] : [''], unique],
    );
    const map = new Map<string, string>();
    for (const row of rows.sort((a, b) => (a.customer_id === '' ? 1 : 0) - (b.customer_id === '' ? 1 : 0))) {
      if (!map.has(row.ref_key)) map.set(row.ref_key, row.product_id);
    }
    return map;
  }

  // ---------- Entrada ----------

  /**
   * Adjuntos del mensaje: fotos (imagen), PDF (documento) y hojas de cálculo (se pasan a texto CSV,
   * una sección por hoja). Máximo 6 archivos.
   */
  private readAttachments(files: Express.Multer.File[]): AiContentBlock[] {
    if (files.length > MAX_IMAGES) throw new BadRequestException(`Sube máximo ${MAX_IMAGES} archivos por mensaje.`);
    return files.map((file) => {
      const name = String(file.originalname || 'archivo');
      if (ALLOWED_TYPES.includes(file.mimetype as AiImageMediaType)) {
        if (file.size > MAX_IMAGE_BYTES) throw new BadRequestException(`La imagen «${name}» pesa más de 5 MB.`);
        return { type: 'image', mediaType: file.mimetype as AiImageMediaType, data: file.buffer.toString('base64') };
      }
      if (file.mimetype === 'application/pdf' || /\.pdf$/i.test(name)) {
        if (file.size > MAX_PDF_BYTES) throw new BadRequestException(`El PDF «${name}» pesa más de 10 MB.`);
        return { type: 'document', data: file.buffer.toString('base64'), title: name.slice(0, 120) };
      }
      if (SHEET_EXTENSIONS.test(name) || /spreadsheet|excel|csv/i.test(file.mimetype)) {
        if (file.size > MAX_SHEET_BYTES) throw new BadRequestException(`El archivo «${name}» pesa más de 5 MB.`);
        return { type: 'text', text: this.sheetToText(file.buffer, name) };
      }
      throw new BadRequestException(`«${name}» no se puede leer. Sube fotos, PDF o Excel.`);
    });
  }

  private sheetToText(buffer: Buffer, name: string): string {
    let workbook: XLSX.WorkBook;
    try {
      workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
    } catch {
      throw new BadRequestException(`No se pudo abrir «${name}». Revisa que sea un Excel o CSV válido.`);
    }
    let budget = MAX_SHEET_CHARS;
    const parts: string[] = [`Archivo de hoja de cálculo «${name}» (convertido a CSV):`];
    for (const sheetName of workbook.SheetNames) {
      if (budget <= 0) break;
      const csv = XLSX.utils
        .sheet_to_csv(workbook.Sheets[sheetName], { blankrows: false })
        .split('\n')
        .filter((row) => row.replace(/,/g, '').trim())
        .join('\n');
      if (!csv) continue;
      const chunk = csv.length > budget ? `${csv.slice(0, budget)}\n[… recortado]` : csv;
      budget -= chunk.length;
      parts.push(`--- Hoja «${sheetName}» ---\n${chunk}`);
    }
    if (parts.length === 1) parts.push('(sin datos)');
    return parts.join('\n');
  }

  private turnText(input: AssistantTurnInput, customer: AssistantCustomer | null): string {
    const history = (input.history ?? [])
      .slice(-12)
      .map((item) => `${item.role === 'user' ? 'Usuario' : 'Asistente'}: ${String(item.text ?? '').slice(0, 1500)}`)
      .join('\n');
    const draft = (input.lines ?? []).slice(0, MAX_LINES).map((line) => ({
      ref: line.ref,
      quantity: line.quantity,
      unit: line.unit,
      note: line.note ?? null,
    }));
    const today = new Intl.DateTimeFormat('es-MX', {
      timeZone: 'America/Tijuana',
      weekday: 'long',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    const todayIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Tijuana' }).format(new Date());
    return [
      `Hoy es ${today} (${todayIso}).`,
      customer ? `Cliente ya elegido: ${customer.name}` : 'Cliente: aún no elegido.',
      history ? `Conversación hasta ahora:\n${history}` : '',
      `Pedido actual (renglones): ${JSON.stringify(draft)}`,
      `Notas generales actuales: ${JSON.stringify(input.notes?.trim() || null)}`,
      `Mensaje nuevo del usuario: ${input.message.trim() || '(solo envió imágenes)'}`,
    ]
      .filter(Boolean)
      .join('\n\n');
  }
}

/** Hora de la IA a HH:mm de 24 horas; cualquier otra cosa se descarta. */
export function normalizeDeliveryTime(value: unknown): string | null {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(String(value ?? '').trim());
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) return null;
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

/** Cliente para la pantalla: su nombre primero; la empresa o razón social como detalle. */
function toCustomer(row: {
  id: string | number;
  name?: string | null;
  lastname?: string | null;
  company_name?: string | null;
  fiscal_razon_social?: string | null;
}): AssistantCustomer {
  const fullName = [row.name, row.lastname].map((part) => String(part ?? '').trim()).filter(Boolean).join(' ');
  const company = String(row.company_name ?? '').trim() || String(row.fiscal_razon_social ?? '').trim();
  const name = fullName || company || 'Cliente';
  const detail = company && normalizeName(company) !== normalizeName(name) ? company : null;
  return { id: String(row.id), name, detail };
}

/** Nombres pegados ("ALMAVERDE" contra "alma verde"): compara sin espacios ni signos. */
function compactScore(query: string, name: string): number {
  const a = normalizeName(query).replace(/[^a-z0-9]/g, '');
  const b = normalizeName(name).replace(/[^a-z0-9]/g, '');
  if (a.length < 3 || b.length < 3) return 0;
  if (a === b) return 1;
  if (Math.min(a.length, b.length) >= 4 && (b.startsWith(a) || a.startsWith(b))) return 0.8;
  return 0;
}

function normalizeName(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}
