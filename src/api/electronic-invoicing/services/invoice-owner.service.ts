import { ConflictException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { pdfLines } from '../../../common/utils/pdf-text.util';
import { CfdiParties, cleanRfc, GENERIC_RFCS, Party, readParties, rfcsIn } from '../utils/invoice-owner.util';

export interface OwnerSuggestion {
  order_id: string;
  folio: string;
  name: string;
  total: number;
  date: string;
  /** El total de la orden es el de la factura. */
  same_total: boolean;
}

/** Lo que recibe la pantalla para avisar de quién es la factura y ofrecer dónde va. */
export interface OwnerMismatch {
  code: 'INVOICE_OWNER_MISMATCH';
  message: string;
  detail: string;
  kind: 'sale' | 'purchase';
  invoice: { folio: string | null; total: number | null };
  belongs_to: Party;
  expected: Party;
  /** false: no puede quedarse aquí ni confirmando. */
  can_keep: boolean;
  suggestions: OwnerSuggestion[];
}

interface UploadedFile {
  buffer: Buffer;
  originalname?: string;
}

interface OrderRow {
  fiscal_id: string | null;
  fiscal_rfc: string | null;
  fiscal_name: string | null;
  party_rfc: string | null;
  party_name: string | null;
}

const CUSTOMER_NAME =
  "COALESCE(NULLIF(c.fiscal_razon_social, ''), NULLIF(c.company_name, ''), TRIM(CONCAT(c.name, ' ', COALESCE(c.lastname, ''))))";
const VENDOR_NAME = "COALESCE(NULLIF(v.razon_social, ''), NULLIF(v.legal_name, ''), NULLIF(v.company_name, ''), v.name)";
const rfcSql = (column: string) => `UPPER(REPLACE(REPLACE(${column}, ' ', ''), '-', ''))`;

/** El aviso admite dejar la factura donde está. */
export const canKeepInvoice = (error: unknown): boolean =>
  error instanceof ConflictException && (error.getResponse() as Partial<OwnerMismatch>).can_keep === true;

/** Revisa por RFC que una factura sea de quien dice la orden, y busca a quién le toca si no lo es. */
@Injectable()
export class InvoiceOwnerService {
  constructor(private readonly dataSource: DataSource) {}

  /** Factura que se registra en una orden de venta. */
  async assertSale(tenantId: string, orderId: string, files: { xml?: UploadedFile; pdf?: UploadedFile }): Promise<void> {
    const order = await this.order(
      `SELECT f.id AS fiscal_id, f.rfc AS fiscal_rfc, f.razon_social AS fiscal_name,
              c.fiscal_rfc AS party_rfc, ${CUSTOMER_NAME} AS party_name
       FROM inv_s_sales_orders o
       LEFT JOIN fiscal_configurations f ON f.id = o.fiscal_configuration_id
       LEFT JOIN customers c ON c.id = o.customer_id
       WHERE o.id = ? AND o.tenant_id = ?`,
      [orderId, tenantId],
    );
    await this.assert('sale', tenantId, order, files);
  }

  /** Factura que se sube a una orden de compra. Lo que no es una factura no se revisa. */
  async assertPurchase(tenantId: string, orderId: string, file: UploadedFile, isInvoice: boolean): Promise<void> {
    const isXml = /\.xml$/i.test(file.originalname ?? '') || file.buffer.subarray(0, 200).toString('utf8').includes('<?xml');
    if (!isXml && !isInvoice) return;
    const order = await this.order(
      `SELECT f.id AS fiscal_id, f.rfc AS fiscal_rfc, f.razon_social AS fiscal_name,
              COALESCE(NULLIF(v.rfc, ''), v.tax_id) AS party_rfc, ${VENDOR_NAME} AS party_name
       FROM inv_s_purchase_order_batch o
       LEFT JOIN fiscal_configurations f ON f.id = o.fiscal_configuration_id
       LEFT JOIN vendors v ON v.id = o.vendor_id
       WHERE o.id = ? AND o.tenant_id = ?`,
      [orderId, tenantId],
    );
    await this.assert('purchase', tenantId, order, isXml ? { xml: file } : { pdf: file });
  }

  private async order(sql: string, params: string[]): Promise<OrderRow | null> {
    const [row] = (await this.dataSource.query(sql, params)) as OrderRow[];
    return row ?? null;
  }

  private async assert(
    kind: 'sale' | 'purchase',
    tenantId: string,
    order: OrderRow | null,
    files: { xml?: UploadedFile; pdf?: UploadedFile },
  ): Promise<void> {
    if (!order) return;
    const cfdi = files.xml ? readParties(files.xml.buffer.toString('utf8')) : null;
    const found = cfdi
      ? await this.fromXml(kind, tenantId, order, cfdi)
      : files.pdf
        ? await this.fromPdf(kind, tenantId, order, files.pdf)
        : null;
    if (found) throw new ConflictException(found);
  }

  private async fromXml(
    kind: 'sale' | 'purchase',
    tenantId: string,
    order: OrderRow,
    cfdi: CfdiParties,
  ): Promise<OwnerMismatch | null> {
    // El complemento y la nota de crédito traen los mismos emisor y receptor que su factura.
    const sale = kind === 'sale';
    const issuer: Party = { rfc: cfdi.issuer_rfc, name: cfdi.issuer_name || cfdi.issuer_rfc };
    const receiver: Party = { rfc: cfdi.receiver_rfc, name: cfdi.receiver_name || cfdi.receiver_rfc };
    const [company, party] = sale ? [issuer, receiver] : [receiver, issuer];
    const expectedCompany: Party = { rfc: cleanRfc(order.fiscal_rfc), name: order.fiscal_name ?? '' };
    const expectedParty: Party = { rfc: cleanRfc(order.party_rfc), name: order.party_name ?? '' };
    const base = {
      code: 'INVOICE_OWNER_MISMATCH' as const,
      kind,
      invoice: { folio: cfdi.folio, total: cfdi.total },
    };
    const ours = await this.ownCompanies(tenantId);

    if (expectedCompany.rfc && company.rfc !== expectedCompany.rfc) {
      const swapped = ours.has(party.rfc) && !ours.has(company.rfc);
      if (swapped) {
        return {
          ...base,
          belongs_to: company,
          expected: expectedCompany,
          can_keep: false,
          suggestions: [],
          message: sale ? `Es una compra a ${company.name}, no una venta` : `Es una venta a ${company.name}, no una compra`,
          detail: sale
            ? `La emitió ${company.name} (${company.rfc}) a nombre de tu empresa. Súbela en la orden de compra de ese proveedor.`
            : `La emitió tu empresa a ${company.name} (${company.rfc}). Regístrala en la orden de venta de ese cliente.`,
        };
      }
      const own = ours.get(company.rfc);
      return {
        ...base,
        belongs_to: { rfc: company.rfc, name: own?.name ?? company.name },
        expected: expectedCompany,
        can_keep: false,
        suggestions: own ? await this.suggest(kind, tenantId, own.id, party.rfc, cfdi.total) : [],
        message: `Es de ${own?.name ?? company.name}, no de ${expectedCompany.name}`,
        detail: sale
          ? `La emitió ${own?.name ?? company.name} (${company.rfc}) y esta orden es de ${expectedCompany.name} (${expectedCompany.rfc}).`
          : `Está a nombre de ${own?.name ?? company.name} (${company.rfc}) y esta compra es de ${expectedCompany.name} (${expectedCompany.rfc}).`,
      };
    }

    if (!expectedParty.rfc || party.rfc === expectedParty.rfc) return null;
    if (GENERIC_RFCS.includes(party.rfc) || GENERIC_RFCS.includes(expectedParty.rfc)) return null;
    const known = await this.knownParty(kind, tenantId, party.rfc);
    const owner: Party = { rfc: party.rfc, name: known ?? party.name };
    return {
      ...base,
      belongs_to: owner,
      expected: expectedParty,
      can_keep: true,
      suggestions: known ? await this.suggest(kind, tenantId, order.fiscal_id, party.rfc, cfdi.total) : [],
      message: `Esta factura es de ${owner.name}, no de ${expectedParty.name}`,
      detail: `El RFC de la factura es ${owner.rfc} y el de ${expectedParty.name} es ${expectedParty.rfc}.`,
    };
  }

  /** De un PDF solo se avisa si trae el RFC de otra persona conocida y no el que se espera. */
  private async fromPdf(
    kind: 'sale' | 'purchase',
    tenantId: string,
    order: OrderRow,
    file: UploadedFile,
  ): Promise<OwnerMismatch | null> {
    const expected: Party = { rfc: cleanRfc(order.party_rfc), name: order.party_name ?? '' };
    if (!expected.rfc || GENERIC_RFCS.includes(expected.rfc)) return null;
    const rfcs = rfcsIn((await pdfLines(file.buffer)).join('\n'));
    if (!rfcs.length || rfcs.includes(expected.rfc)) return null;
    const ours = await this.ownCompanies(tenantId);
    for (const rfc of rfcs) {
      if (ours.has(rfc)) continue;
      const name = await this.knownParty(kind, tenantId, rfc);
      if (!name) continue;
      return {
        code: 'INVOICE_OWNER_MISMATCH',
        kind,
        invoice: { folio: null, total: null },
        belongs_to: { rfc, name },
        expected,
        can_keep: true,
        suggestions: await this.suggest(kind, tenantId, order.fiscal_id, rfc, null),
        message: `Esta factura parece de ${name}, no de ${expected.name}`,
        detail: `El PDF trae el RFC ${rfc} y no el de ${expected.name} (${expected.rfc}).`,
      };
    }
    return null;
  }

  private async ownCompanies(tenantId: string): Promise<Map<string, { id: string; name: string }>> {
    const rows: Array<{ id: string; rfc: string; name: string }> = await this.dataSource.query(
      'SELECT id, rfc, razon_social AS name FROM fiscal_configurations WHERE tenant_id = ?',
      [tenantId],
    );
    return new Map(rows.map((row) => [cleanRfc(row.rfc), { id: row.id, name: row.name }]));
  }

  private async knownParty(kind: 'sale' | 'purchase', tenantId: string, rfc: string): Promise<string | null> {
    const [row] = (await this.dataSource.query(
      kind === 'sale'
        ? `SELECT ${CUSTOMER_NAME} AS name FROM customers c WHERE c.tenant_id = ? AND ${rfcSql('c.fiscal_rfc')} = ? LIMIT 1`
        : `SELECT ${VENDOR_NAME} AS name FROM vendors v WHERE v.tenant_id = ? AND ${rfcSql("COALESCE(NULLIF(v.rfc, ''), v.tax_id)")} = ? LIMIT 1`,
      [tenantId, rfc],
    )) as Array<{ name: string }>;
    return row?.name ?? null;
  }

  /** Órdenes de esa persona sin factura, primero las que tienen el mismo total. */
  private async suggest(
    kind: 'sale' | 'purchase',
    tenantId: string,
    fiscalId: string | null,
    rfc: string,
    total: number | null,
  ): Promise<OwnerSuggestion[]> {
    if (!fiscalId) return [];
    const params = [tenantId, fiscalId, rfc, total ?? 0];
    const rows: Array<{ id: string; folio: string; name: string; total: string; date: string }> =
      await this.dataSource.query(
        kind === 'sale'
          ? `SELECT o.id, o.folio, ${CUSTOMER_NAME} AS name, o.total, DATE_FORMAT(o.created_at, '%Y-%m-%d') AS date
             FROM inv_s_sales_orders o JOIN customers c ON c.id = o.customer_id
             WHERE o.tenant_id = ? AND o.fiscal_configuration_id = ? AND ${rfcSql('c.fiscal_rfc')} = ?
               AND o.general_status <> 'Cancelada'
               AND NOT EXISTS (SELECT 1 FROM electronic_invoices e WHERE e.source_id = o.id
                 AND e.source_module = 'sales_orders' AND e.tipo_comprobante = 'I' AND e.stamp_status = 'stamped')
               AND NOT EXISTS (SELECT 1 FROM electronic_invoice_orders l JOIN electronic_invoices e
                 ON e.id = l.electronic_invoice_id AND e.stamp_status = 'stamped' WHERE l.sales_order_id = o.id)
             ORDER BY ABS(o.total - ?), o.created_at DESC LIMIT 5`
          : `SELECT o.id, o.folio, ${VENDOR_NAME} AS name, COALESCE(NULLIF(o.received_total, 0), o.requested_total, 0) AS total,
                    DATE_FORMAT(o.created_at, '%Y-%m-%d') AS date
             FROM inv_s_purchase_order_batch o JOIN vendors v ON v.id = o.vendor_id
             WHERE o.tenant_id = ? AND o.fiscal_configuration_id = ?
               AND ${rfcSql("COALESCE(NULLIF(v.rfc, ''), v.tax_id)")} = ? AND o.general_status <> 'Cancelada'
             ORDER BY ABS(COALESCE(NULLIF(o.received_total, 0), o.requested_total, 0) - ?), o.created_at DESC LIMIT 5`,
        params,
      );
    return rows.map((row) => ({
      order_id: row.id,
      folio: row.folio,
      name: row.name,
      total: Number(row.total),
      date: row.date,
      same_total: total !== null && Math.abs(Number(row.total) - total) < 1,
    }));
  }
}
