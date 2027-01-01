import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AiClientService } from './ai-client.service';
import {
  AssistantDraftLine,
  AssistantHistoryItem,
  AssistantLine,
  AssistantProduct,
  MAX_LINES,
  MAX_OPTIONS,
  OrderAssistantBase,
} from './order-assistant.base';
import { similarCustomers } from '../utils/customer-match.util';
import { matchScore, obviousMatch, searchTokens } from '../utils/order-match.util';
import {
  ASSISTANT_EXTRACT_SCHEMA,
  ASSISTANT_SYSTEM,
  ASSISTANT_RESOLVE_SYSTEM,
} from '../utils/sales-order-assistant.prompts';

/** Lo que admite el campo Notas del borrador. */
const MAX_NOTES = 500;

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

/**
 * Crear orden de venta con IA (chat): la IA lee el mensaje y las capturas, arma los renglones,
 * y aquí se buscan en el catálogo. Lo obvio se resuelve solo; lo dudoso lo desempata la IA o
 * queda con opciones para que el usuario elija. Lo que el usuario confirma se recuerda por cliente.
 */
@Injectable()
export class SalesOrderAssistantService extends OrderAssistantBase {
  constructor(ai: AiClientService, @InjectDataSource() dataSource: DataSource) {
    super(ai, dataSource);
  }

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

    const lines = await this.resolveLines(tenantId, rawLines, input.lines, {
      aliasScopes: customerId ? [customerId, ''] : [''],
      resolveSystem: ASSISTANT_RESOLVE_SYSTEM,
    });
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
  learn(tenantId: string, customerId: string | null, items: { ref: string; product_id: string }[]): Promise<{ saved: number }> {
    return this.saveAliases(tenantId, customerId ?? '', items);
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
