import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource } from 'typeorm';
import * as XLSX from 'xlsx';
import { ProductVocabulary, correctProductSearch, loadProductVocabulary } from '../../products/utils/product-search-correction.util';
import { UNCONFIRMED_MEASURE_MAX, compareMeasures, measuredScore } from '../utils/measure-match.util';
import { matchScore, obviousMatch, refKey, searchTokens } from '../utils/order-match.util';
import { ASSISTANT_RESOLVE_SCHEMA } from '../utils/sales-order-assistant.prompts';
import { AiClientService, AiContentBlock, AiImageMediaType } from './ai-client.service';

const ALLOWED_TYPES: AiImageMediaType[] = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_SHEET_BYTES = 5 * 1024 * 1024;
/** Texto máximo por hoja de cálculo (lo demás se corta y se avisa). */
const MAX_SHEET_CHARS = 60000;
const MAX_IMAGES = 6;
const SHEET_EXTENSIONS = /\.(xlsx|xlsm|xls|csv|ods)$/i;
export const MAX_OPTIONS = 5;
export const MAX_LINES = 120;
/** Productos del proveedor que se le muestran a la IA cuando ninguno se parece por nombre. */
const MAX_PREFERRED_FALLBACK = 30;
/** No se parece por escrito: solo está porque se le ha comprado a este proveedor. */
const WEAK_SCORE = 0;

export interface AssistantHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

export interface AssistantDraftLine {
  ref: string;
  /** Código del producto en el documento (compras). */
  code?: string | null;
  quantity: number | null;
  unit: string | null;
  note?: string | null;
  /** Producto que ya eligió el usuario para esta referencia. */
  product_id?: string | null;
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

interface ResolveResult {
  decisions: { index: number; choice: number | null; ambiguous: boolean }[];
}

export interface ProductRow {
  id: string;
  name: string;
  sku: string | null;
  external_sku: string | null;
}

/** Renglón como lo leyó la IA. */
export interface RawOrderLine {
  ref: string;
  quantity: number | null;
  unit: string | null;
  note: string | null;
  code?: string | null;
  /** Cómo se llamaría en un catálogo en español; solo para buscar. */
  search?: string | null;
}

export interface ResolveLinesOptions {
  /** A quién pertenece lo aprendido, del más al menos específico. */
  aliasScopes: string[];
  resolveSystem: string;
  /** Lo que ya se le ha comprado al proveedor. */
  preferred?: ProductRow[];
  /** Una medida distinta es otro producto (madera y herrajes): no se elige sola. */
  strictMeasures?: boolean;
  maxOptions?: number;
}

/** Llave de lo aprendido: el código del documento distingue renglones con la misma descripción. */
export function aliasKey(line: { ref: string; code?: string | null }): string {
  return refKey([line.code, line.ref].filter(Boolean).join(' '));
}

/**
 * Lo común de crear órdenes con IA (venta y compra): leer los adjuntos, buscar cada renglón en el catálogo
 * y recordar qué producto es cada referencia.
 */
export abstract class OrderAssistantBase {
  constructor(
    protected readonly ai: AiClientService,
    protected readonly dataSource: DataSource,
  ) {}

  /** Recuerda qué producto es cada referencia; `scope` es el cliente o el proveedor. */
  protected async saveAliases(tenantId: string, scope: string, items: { ref: string; code?: string | null; product_id: string }[]): Promise<{ saved: number }> {
    const clean = items
      .map((item) => ({ key: aliasKey(item), ref: String(item.ref ?? '').trim().slice(0, 255), product_id: String(item.product_id ?? '') }))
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
        [randomUUID(), tenantId, scope, item.key, item.ref, item.product_id],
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

  /** Pone la existencia disponible a cada producto (suma de lotes; por sucursal si se indica). */
  protected async attachStock(tenantId: string, branchId: string | null, products: AssistantProduct[]): Promise<void> {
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

  // ---------- Productos ----------

  protected async resolveLines(
    tenantId: string,
    rawLines: RawOrderLine[],
    previous: AssistantDraftLine[],
    options: ResolveLinesOptions,
  ): Promise<AssistantLine[]> {
    const chosen = new Map<string, string>();
    for (const line of previous ?? []) {
      if (line?.product_id && line.ref) chosen.set(aliasKey(line), String(line.product_id));
    }
    const keys = rawLines.map(aliasKey);
    const aliases = await this.loadAliases(tenantId, options.aliasScopes, keys);
    const fixedIds = Array.from(new Set([...keys.map((key) => chosen.get(key) ?? aliases.get(key)).filter(Boolean)])) as string[];
    const fixedProducts = await this.loadProducts(tenantId, fixedIds);

    const lines: AssistantLine[] = [];
    const pending: { index: number; candidates: (AssistantProduct & { score: number })[] }[] = [];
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
      const candidates = await this.findCandidates(tenantId, text, raw, options);
      const decision = obviousMatch(candidates.map((item) => item.score));
      if (decision === 'found') {
        lines.push({ ...base, status: 'found', source: 'catalog', product: candidates[0], options: candidates.slice(1) });
      } else if (!candidates.length) {
        lines.push({ ...base, status: 'not_found', source: null, product: null, options: [] });
      } else {
        lines.push({ ...base, status: 'ambiguous', source: null, product: null, options: candidates });
        pending.push({ index: lines.length - 1, candidates });
      }
    }

    if (pending.length) {
      const suggested = await this.breakTies(tenantId, lines, pending, options.resolveSystem);
      for (const { index, candidates } of pending) {
        const line = lines[index];
        // Salieron solo por ser del proveedor: si la IA no reconoció ninguno, no son opciones.
        const unrelated = candidates.every((item) => item.score === WEAK_SCORE) && !suggested.has(index);
        if (line.status === 'ambiguous' && unrelated) line.status = 'not_found';
        line.options = unrelated ? [] : line.options.slice(0, MAX_OPTIONS);
      }
    }
    return lines;
  }

  /**
   * Candidatos del catálogo, del más al menos parecido. En compras también cuentan el código del documento,
   * el nombre en español que propone la IA y lo que ya se le ha comprado al proveedor.
   */
  private async findCandidates(
    tenantId: string,
    text: string,
    raw: RawOrderLine,
    options: ResolveLinesOptions,
  ): Promise<(AssistantProduct & { score: number })[]> {
    const code = String(raw.code ?? '').trim();
    const strict = options.strictMeasures === true;
    // En compras también cuenta el texto original: un nombre idéntico se elige solo.
    const names = Array.from(new Set([text, strict ? String(raw.ref).trim() : '', String(raw.search ?? '').trim()])).filter(Boolean);
    const score = strict ? measuredScore : matchScore;
    const terms = code ? [...names, code] : names;
    const rows = new Map<string, ProductRow>();
    for (const term of terms) {
      for (const row of await this.findProductRows(tenantId, term, strict ? 300 : 80)) rows.set(row.id, row);
    }
    for (const row of options.preferred ?? []) rows.set(row.id, row);
    const preferred = new Set((options.preferred ?? []).map((row) => row.id));
    const scored = Array.from(rows.values()).map((row): AssistantProduct & { score: number } => {
      const byName = Math.max(...names.map((term) => score(term, row)));
      // Un código igual con un nombre que no se parece puede ser casualidad: queda como opción.
      const byCode = code && matchScore(code, row) === 1 ? (byName >= 0.2 ? 1 : 0.7) : 0;
      const boost = preferred.has(row.id) && byName >= 0.34 && byName < 0.98 ? 0.1 : 0;
      const boosted = Math.min(boost ? 0.98 : 1, byName + boost);
      // Ser del proveedor acerca al producto, pero no confirma la medida.
      const unconfirmed = strict && byName < 1 && names.every((term) => compareMeasures(term, row.name).status === 'different');
      return { id: row.id, name: row.name, sku: row.sku, score: Math.max(unconfirmed ? Math.min(boosted, UNCONFIRMED_MEASURE_MAX) : boosted, byCode) };
    });
    const sorted = scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'es'));
    const good = sorted.filter((item) => item.score >= 0.34).slice(0, options.maxOptions ?? MAX_OPTIONS);
    if (good.length || !options.preferred?.length) return good;
    // Documento en otro idioma: nada se parece por escrito, pero la IA puede reconocerlo entre lo del proveedor.
    return options.preferred.slice(0, MAX_PREFERRED_FALLBACK).map((row) => ({ id: row.id, name: row.name, sku: row.sku, score: WEAK_SCORE }));
  }

  /** La IA desempata entre candidatos parecidos; si sigue la duda, quedan como opciones. */
  private async breakTies(
    tenantId: string,
    lines: AssistantLine[],
    pending: { index: number; candidates: AssistantProduct[] }[],
    system: string,
  ): Promise<Set<number>> {
    const listing = pending
      .map((item, position) => {
        const options = item.candidates.map((candidate, i) => `   ${i + 1}. ${candidate.name}${candidate.sku ? ` [${candidate.sku}]` : ''}`).join('\n');
        const line = lines[item.index];
        return `#${position} Pedido: "${line.ref}"${line.unit ? ` (${line.unit})` : ''}\n${options}`;
      })
      .join('\n\n');
    const suggested = new Set<number>();
    let result: ResolveResult | null = null;
    try {
      result = await this.ai.structured<ResolveResult>(tenantId, {
        system,
        content: [{ type: 'text', text: listing }],
        schema: ASSISTANT_RESOLVE_SCHEMA,
        maxTokens: 4000,
      });
    } catch {
      return suggested; // Sin desempate: quedan con opciones para el usuario.
    }
    for (const decision of result?.decisions ?? []) {
      const item = pending[decision.index];
      if (!item) continue;
      const line = lines[item.index];
      const choice = decision.choice != null ? item.candidates[decision.choice - 1] : undefined;
      if (choice) suggested.add(item.index);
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
    return suggested;
  }

  protected async findProductRows(tenantId: string, ref: string, limit: number): Promise<ProductRow[]> {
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

  protected async loadProducts(tenantId: string, ids: string[]): Promise<Map<string, AssistantProduct>> {
    if (!ids.length) return new Map();
    const rows: ProductRow[] = await this.dataSource.query(
      `SELECT id, name, sku, external_sku FROM products WHERE tenant_id = ? AND is_active = 1 AND id IN (?)`,
      [tenantId, ids],
    );
    return new Map(rows.map((row) => [row.id, { id: row.id, name: row.name, sku: row.sku }]));
  }

  private async loadAliases(tenantId: string, scopes: string[], keys: string[]): Promise<Map<string, string>> {
    const unique = Array.from(new Set(keys.filter(Boolean)));
    if (!unique.length || !scopes.length) return new Map();
    // `customer_id` guarda el cliente o el proveedor. Gana el primer alcance; vacío es lo general de la empresa.
    const rows: { ref_key: string; product_id: string; customer_id: string }[] = await this.dataSource.query(
      `SELECT ref_key, product_id, customer_id FROM ai_order_aliases
       WHERE tenant_id = ? AND customer_id IN (?) AND ref_key IN (?)`,
      [tenantId, scopes, unique],
    );
    const map = new Map<string, string>();
    for (const row of rows.sort((a, b) => scopes.indexOf(a.customer_id) - scopes.indexOf(b.customer_id))) {
      if (!map.has(row.ref_key)) map.set(row.ref_key, row.product_id);
    }
    return map;
  }

  // ---------- Entrada ----------

  /**
   * Adjuntos del mensaje: fotos (imagen), PDF (documento) y hojas de cálculo (se pasan a texto CSV,
   * una sección por hoja). Máximo 6 archivos.
   */
  protected readAttachments(files: Express.Multer.File[]): AiContentBlock[] {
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
}
