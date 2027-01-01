import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { parseStoredVendorInvoiceNumbers } from '../../purchase-orders/utils/purchase-order-vendor-invoice.util';
import { matchVendor } from '../utils/vendor-match.util';
import { PURCHASE_ASSISTANT_SCHEMA, PURCHASE_ASSISTANT_SYSTEM, PURCHASE_RESOLVE_SYSTEM } from '../utils/purchase-order-assistant.prompts';
import { AiClientService } from './ai-client.service';
import {
  AssistantDraftLine,
  AssistantHistoryItem,
  AssistantLine,
  AssistantProduct,
  MAX_LINES,
  OrderAssistantBase,
  ProductRow,
  RawOrderLine,
} from './order-assistant.base';

const MAX_NOTES = 500;
const MAX_EXPENSES = 80;
const MAX_INVOICES = 20;
/** Opciones que ve la IA por renglón; al usuario le llegan menos. */
const CANDIDATES = 10;

type Currency = 'MXN' | 'USD';

export interface PurchaseExpense {
  concept: string;
  amount: number | null;
  currency: Currency;
  /** Viene en la factura del proveedor: suma a lo que se le paga. */
  include_in_invoice: boolean;
}

export interface PurchaseDraftLine extends AssistantDraftLine {
  unit_cost: number | null;
  amount: number | null;
  iva_percentage: number | null;
}

interface PurchaseHeader {
  currency: Currency | null;
  invoice_numbers: string[];
  pedimento_number: string | null;
  customs_date: string | null;
  customs_exchange_rate: number | null;
  delivery_date: string | null;
  notes: string | null;
  document_total: number | null;
}

/** El borrador que se ve en pantalla. */
export interface PurchaseDraft extends PurchaseHeader {
  lines: PurchaseDraftLine[];
  expenses: PurchaseExpense[];
}

export interface PurchaseTurnInput {
  message: string;
  history: AssistantHistoryItem[];
  draft: Partial<PurchaseDraft>;
  vendor_id: string | null;
  billing_branch_id: string | null;
}

export interface PurchaseUnit {
  product_id: string;
  uom_id: string;
  name: string;
  /** Lo que cobró este proveedor la última vez; null si nunca se le ha comprado en esa unidad. */
  cost: number | null;
  currency: Currency | null;
  iva_percentage: number | null;
}

/** Lo que hay que revisar del borrador contra el catálogo y las órdenes del proveedor. */
export interface PurchaseReview {
  /** Unidades de cada producto, la base primero. */
  units: PurchaseUnit[];
  /** Órdenes vivas de este proveedor que ya tienen alguna de estas facturas. */
  duplicates: { id: string; folio: string; invoice: string }[];
}

export interface PurchaseVendor {
  id: string;
  name: string;
  detail: string | null;
  vendor_type: string | null;
}

export interface PurchaseLine extends AssistantLine {
  code: string | null;
  unit_cost: number | null;
  amount: number | null;
  iva_percentage: number | null;
}

export interface PurchaseTurnResult extends PurchaseHeader {
  reply: string;
  vendor: {
    status: 'found' | 'ambiguous' | 'not_found' | 'missing';
    hint: string | null;
    selected: PurchaseVendor | null;
    options: PurchaseVendor[];
  };
  lines: PurchaseLine[];
  expenses: PurchaseExpense[];
}

interface ExtractedLine extends RawOrderLine {
  unit_cost: number | null;
  amount: number | null;
  iva_percentage: number | null;
}

type ExtractResult = Partial<PurchaseHeader> & {
  reply?: string;
  vendor_hint?: string | null;
  vendor_rfc?: string | null;
  lines?: ExtractedLine[];
  expenses?: PurchaseExpense[];
};

interface VendorRow {
  id: string;
  name: string | null;
  company_name: string | null;
  legal_name: string | null;
  razon_social: string | null;
  rfc: string | null;
  tax_id: string | null;
  vendor_type: string | null;
}

const VENDOR_COLUMNS = 'id, name, company_name, legal_name, razon_social, rfc, tax_id, vendor_type';

/**
 * Crear orden de compra con IA: lee la factura o cotización del proveedor (y la cuenta de gastos), busca
 * proveedor y productos en el catálogo y separa los gastos del costo real. Solo arma el borrador: la orden
 * la guarda el usuario en el alta normal. Lo confirmado se recuerda por proveedor.
 */
@Injectable()
export class PurchaseOrderAssistantService extends OrderAssistantBase {
  constructor(ai: AiClientService, @InjectDataSource() dataSource: DataSource) {
    super(ai, dataSource);
  }

  async turn(tenantId: string, input: PurchaseTurnInput, files: Express.Multer.File[] = []): Promise<PurchaseTurnResult> {
    const attachments = this.readAttachments(files);
    if (!input.message.trim() && !attachments.length) {
      throw new BadRequestException('Escribe qué compraste o sube la factura o cotización del proveedor.');
    }
    const [chosenVendor, concepts] = await Promise.all([
      input.vendor_id ? this.loadVendor(tenantId, input.vendor_id) : Promise.resolve(null),
      this.usualConcepts(tenantId),
    ]);

    const extracted = await this.ai.structured<ExtractResult>(tenantId, {
      system: PURCHASE_ASSISTANT_SYSTEM,
      content: [...attachments, { type: 'text', text: this.turnText(input, chosenVendor, concepts) }],
      schema: PURCHASE_ASSISTANT_SCHEMA,
      maxTokens: 20000,
      timeoutMs: 150_000,
      refusalMessage: 'La IA no pudo leer este documento. Intenta con otro archivo o escribe la compra.',
    });

    const vendor = chosenVendor
      ? { status: 'found' as const, hint: null, selected: chosenVendor, options: [] }
      : await this.resolveVendor(tenantId, extracted?.vendor_hint ?? null, extracted?.vendor_rfc ?? null);
    const vendorId = vendor.selected?.id ?? null;

    const rawLines = (Array.isArray(extracted?.lines) ? extracted.lines : [])
      .filter((line) => String(line?.ref ?? '').trim())
      .slice(0, MAX_LINES)
      .map((line) => ({ ...line, code: text(line.code, 80), search: text(line.search, 200) }));
    const resolved = await this.resolveLines(tenantId, rawLines, input.draft.lines ?? [], {
      aliasScopes: vendorId ? [vendorScope(vendorId)] : [],
      resolveSystem: PURCHASE_RESOLVE_SYSTEM,
      preferred: vendorId ? await this.vendorProducts(tenantId, vendorId) : [],
      strictMeasures: true,
      maxOptions: CANDIDATES,
    });
    const products = resolved.flatMap((line) => [line.product, ...line.options]).filter((item): item is AssistantProduct => !!item);
    await this.attachStock(tenantId, input.billing_branch_id, products);

    return {
      reply: text(extracted?.reply, 2000) ?? 'Listo, revisa el borrador.',
      vendor,
      currency: extracted?.currency === 'USD' || extracted?.currency === 'MXN' ? extracted.currency : null,
      invoice_numbers: cleanInvoices(extracted?.invoice_numbers),
      pedimento_number: text(extracted?.pedimento_number, 30),
      customs_date: isoDate(extracted?.customs_date),
      customs_exchange_rate: positive(extracted?.customs_exchange_rate, 4),
      delivery_date: isoDate(extracted?.delivery_date),
      notes: text(extracted?.notes, MAX_NOTES),
      document_total: positive(extracted?.document_total, 2),
      lines: resolved.map((line, index) => ({
        ...line,
        code: rawLines[index].code,
        unit_cost: amount(rawLines[index].unit_cost, 4),
        amount: amount(rawLines[index].amount, 2),
        iva_percentage: percentage(rawLines[index].iva_percentage),
      })),
      expenses: cleanExpenses(extracted?.expenses),
    };
  }

  /** Unidades y último costo de los productos del borrador, y facturas que ya están en otra orden. */
  async review(tenantId: string, vendorId: string | null, productIds: string[], invoices: string[]): Promise<PurchaseReview> {
    const [units, duplicates] = await Promise.all([
      this.productUnits(tenantId, vendorId, Array.from(new Set(productIds))),
      vendorId ? this.findDuplicates(tenantId, vendorId, cleanInvoices(invoices)) : Promise.resolve([]),
    ]);
    return { units, duplicates };
  }

  /** Recuerda por proveedor qué producto es cada descripción o código de sus facturas. */
  async learn(tenantId: string, vendorId: string, items: { ref: string; code?: string | null; product_id: string }[]): Promise<{ saved: number }> {
    await this.loadVendor(tenantId, vendorId);
    return this.saveAliases(tenantId, vendorScope(vendorId), items);
  }

  // ---------- Proveedor ----------

  private async loadVendor(tenantId: string, vendorId: string): Promise<PurchaseVendor> {
    const rows: VendorRow[] = await this.dataSource.query(
      `SELECT ${VENDOR_COLUMNS} FROM vendors WHERE tenant_id = ? AND id = ? LIMIT 1`,
      [tenantId, vendorId],
    );
    if (!rows.length) throw new NotFoundException('Proveedor no encontrado');
    return toVendor(rows[0]);
  }

  private async resolveVendor(tenantId: string, hint: string | null, rfc: string | null): Promise<PurchaseTurnResult['vendor']> {
    const name = text(hint, 200);
    if (!name && !rfc) return { status: 'missing', hint: null, selected: null, options: [] };
    const rows: VendorRow[] = await this.dataSource.query(
      `SELECT ${VENDOR_COLUMNS} FROM vendors WHERE tenant_id = ? AND (status IS NULL OR LOWER(status) <> 'inactive')`,
      [tenantId],
    );
    const match = matchVendor(name ?? '', rfc, rows);
    return {
      status: match.status,
      hint: name ?? rfc,
      selected: match.selected ? toVendor(match.selected) : null,
      options: match.options.map(toVendor),
    };
  }

  /** Lo que ya se le ha comprado al proveedor (cada orden guarda su costo). */
  private vendorProducts(tenantId: string, vendorId: string): Promise<ProductRow[]> {
    return this.dataSource.query(
      `SELECT p.id, p.name, p.sku, p.external_sku FROM products p
       WHERE p.tenant_id = ? AND p.is_active = 1
         AND p.id IN (SELECT c.product_id FROM product_vendor_costs c WHERE c.vendor_id = ?)
       ORDER BY p.name LIMIT 500`,
      [tenantId, vendorId],
    );
  }

  private async findDuplicates(tenantId: string, vendorId: string, invoices: string[]): Promise<PurchaseReview['duplicates']> {
    if (!invoices.length) return [];
    const wanted = new Set(invoices.map(invoiceKey));
    const rows: { id: string; folio: string; vendor_invoice_number: string | null; vendor_invoice_numbers: unknown }[] =
      await this.dataSource.query(
        `SELECT id, folio, vendor_invoice_number, vendor_invoice_numbers FROM inv_s_purchase_order_batch
         WHERE tenant_id = ? AND vendor_id = ? AND general_status <> 'Cancelada'
           AND (vendor_invoice_number IS NOT NULL OR vendor_invoice_numbers IS NOT NULL)`,
        [tenantId, vendorId],
      );
    return rows.flatMap((row) => {
      const stored = parseStoredVendorInvoiceNumbers(row.vendor_invoice_numbers as never, row.vendor_invoice_number);
      const invoice = stored.find((number) => wanted.has(invoiceKey(number)));
      return invoice ? [{ id: row.id, folio: row.folio, invoice }] : [];
    });
  }

  // ---------- Productos y gastos ----------

  private async productUnits(tenantId: string, vendorId: string | null, productIds: string[]): Promise<PurchaseUnit[]> {
    if (!productIds.length) return [];
    const rows: (Omit<PurchaseUnit, 'cost' | 'currency' | 'iva_percentage'> & {
      cost: string | null;
      currency: string | null;
      iva_percentage: string | null;
    })[] = await this.dataSource.query(
      `SELECT pu.product_id, pu.uom_catalog_id AS uom_id, u.name, c.cost, c.currency, c.iva_percentage
       FROM product_uoms pu
       JOIN products p ON p.id = pu.product_id AND p.tenant_id = ?
       JOIN uom_catalog u ON u.id = pu.uom_catalog_id
       LEFT JOIN product_vendor_costs c ON c.product_uom_id = pu.id AND c.vendor_id = ?
       WHERE pu.product_id IN (?)
       ORDER BY pu.is_base DESC, u.name`,
      [tenantId, vendorId ?? '', productIds],
    );
    return rows.map((row) => ({
      product_id: row.product_id,
      uom_id: row.uom_id,
      name: row.name,
      cost: row.cost == null ? null : Number(row.cost),
      currency: row.cost == null ? null : row.currency === 'USD' ? 'USD' : 'MXN',
      iva_percentage: row.iva_percentage == null ? null : Number(row.iva_percentage),
    }));
  }

  /** Conceptos de gasto que ya usa la empresa, para no escribir el mismo de varias formas. */
  private async usualConcepts(tenantId: string): Promise<string[]> {
    const rows: { concept: string }[] = await this.dataSource.query(
      `SELECT concept FROM inv_s_purchase_order_landed_cost_line
       WHERE tenant_id = ? GROUP BY concept ORDER BY COUNT(*) DESC LIMIT 30`,
      [tenantId],
    );
    return rows.map((row) => row.concept);
  }

  private turnText(input: PurchaseTurnInput, vendor: PurchaseVendor | null, concepts: string[]): string {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Tijuana' }).format(new Date());
    const history = (input.history ?? [])
      .slice(-12)
      .map((item) => `${item.role === 'user' ? 'Usuario' : 'Asistente'}: ${String(item.text ?? '').slice(0, 1500)}`)
      .join('\n');
    const { lines = [], expenses = [], ...header } = input.draft ?? {};
    const draft = {
      ...header,
      lines: lines.slice(0, MAX_LINES).map(({ product_id: _product, ...line }) => line),
      expenses: expenses.slice(0, MAX_EXPENSES),
    };
    return [
      `Hoy es ${today}.`,
      vendor ? `Proveedor ya elegido: ${vendor.name}` : 'Proveedor: aún no elegido.',
      concepts.length ? `Conceptos de gasto que ya usa la empresa: ${concepts.join(', ')}` : '',
      history ? `Conversación hasta ahora:\n${history}` : '',
      `Borrador actual: ${JSON.stringify(draft)}`,
      `Mensaje nuevo del usuario: ${input.message.trim() || '(solo envió archivos)'}`,
    ]
      .filter(Boolean)
      .join('\n\n');
  }
}

/** Lo aprendido de un proveedor se guarda aparte de lo de los clientes en la misma tabla. */
export function vendorScope(vendorId: string): string {
  return `vendor:${vendorId}`;
}

function toVendor(row: VendorRow): PurchaseVendor {
  const name = [row.company_name, row.razon_social, row.name].map((value) => String(value ?? '').trim()).find(Boolean) ?? 'Proveedor';
  return { id: row.id, name, detail: text(row.rfc, 20) ?? text(row.tax_id, 40), vendor_type: row.vendor_type ?? null };
}

function text(value: unknown, max: number): string | null {
  return String(value ?? '').trim().slice(0, max) || null;
}

/** Número de 0 en adelante; cualquier otra cosa es null. */
function amount(value: unknown, decimals: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
  return Number(value.toFixed(decimals));
}

function positive(value: unknown, decimals: number): number | null {
  return amount(value, decimals) || null;
}

function percentage(value: unknown): number | null {
  const parsed = amount(value, 2);
  return parsed != null && parsed <= 100 ? parsed : null;
}

function isoDate(value: unknown): string | null {
  const date = String(value ?? '').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) ? date : null;
}

function invoiceKey(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function cleanInvoices(value: unknown): string[] {
  const list = Array.isArray(value) ? value.map((item) => text(item, 60)).filter((item): item is string => !!item) : [];
  return Array.from(new Map(list.map((item) => [invoiceKey(item), item])).values()).slice(0, MAX_INVOICES);
}

function cleanExpenses(value: unknown): PurchaseExpense[] {
  return (Array.isArray(value) ? value : [])
    .map((item) => ({
      concept: text(item?.concept, 120) ?? 'Gasto',
      amount: amount(item?.amount, 2),
      currency: (item?.currency === 'USD' ? 'USD' : 'MXN') as Currency,
      include_in_invoice: item?.include_in_invoice === true,
    }))
    .slice(0, MAX_EXPENSES);
}
