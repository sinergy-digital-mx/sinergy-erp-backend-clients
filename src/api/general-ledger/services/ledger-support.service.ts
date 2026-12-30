import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import JSZip from 'jszip';
import { DataSource, In } from 'typeorm';
import { buildExportSubtitle, buildStyledExcelWorkbook } from '../../../common/utils/excel-export.util';
import { pdfLines } from '../../../common/utils/pdf-text.util';
import { S3Service } from '../../../common/services/s3.service';
import { FiscalConfiguration } from '../../../entities/billing/fiscal-configuration.entity';
import { LedgerEntryDocument } from '../../../entities/general-ledger/ledger-entry-document.entity';
import { LedgerEntryFile } from '../../../entities/general-ledger/ledger-entry-file.entity';
import type { LedgerEntryType } from '../../../entities/general-ledger/ledger-entry.entity';
import { ReceivedInvoice } from '../../../entities/general-ledger/received-invoice.entity';
import { ElectronicInvoicePdfService } from '../../electronic-invoicing/services/electronic-invoice-pdf.service';
import { cleanRfc } from '../../electronic-invoicing/utils/invoice-owner.util';
import { commonWords } from '../utils/bank-match.util';
import { entryPdf } from '../utils/entry-pdf.util';
import { round2, shortDate } from '../utils/ledger-postings.util';
import { summarizeReceived } from '../utils/received-cfdi.util';
import { entryName, monthRange } from './ledger-banks.service';
import { LedgerEntriesService } from './ledger-entries.service';
import { LedgerSetupService } from './ledger-setup.service';

interface UploadedFile {
  originalname: string;
  buffer: Buffer;
  mimetype?: string;
}

/** ok: está · missing: falta · none: no hace falta (se pagó de contado) · unknown: primero hay que tener la factura. */
export type SupportState = 'ok' | 'missing' | 'none' | 'unknown';

export interface RefundRow {
  entry_id: string;
  type: LedgerEntryType;
  number: number | null;
  status: 'draft' | 'posted';
  date: string;
  concept: string;
  name: string;
  rfc: string | null;
  /** Lo que salió del banco o de la caja. */
  paid: number;
  vat: number;
  invoice: SupportState;
  complement: SupportState;
  receipt: SupportState;
  complete: boolean;
  invoices: Array<{ uuid: string; folio: string | null; payment_method: string | null }>;
  /** Facturas que esperan esta póliza y las que ya están. */
  invoices_needed: number;
  files: Array<{ id: string; file_name: string }>;
}

export interface UploadResult {
  file: string;
  /** invoice, complement y receipt quedaron guardados. unmatched: no se supo de qué póliza es. */
  result: 'invoice' | 'complement' | 'credit_note' | 'receipt' | 'unmatched' | 'error';
  detail: string;
}

const RECEIPT_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};
const MAX_ZIP = 400;

/** Archivos que respaldan una póliza y la carpeta que pide el SAT para devolver el IVA. */
@Injectable()
export class LedgerSupportService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly setup: LedgerSetupService,
    private readonly entries: LedgerEntriesService,
    private readonly s3: S3Service,
    private readonly invoicePdf: ElectronicInvoicePdfService,
  ) {}

  async entryFiles(tenantId: string, entryId: string) {
    await this.entries.detail(tenantId, entryId);
    const documents = await this.dataSource
      .getRepository(LedgerEntryDocument)
      .find({ where: { entry_id: entryId }, select: ['id', 'source_type', 'source_id'] });
    const rows = await this.filesOf(tenantId, [{ entry_id: entryId, documents }]);
    return (rows.get(entryId) ?? []).map(({ s3_key, ...row }) => row);
  }

  async addFiles(tenantId: string, userId: string, entryId: string, files: UploadedFile[]) {
    const entry = await this.entries.detail(tenantId, entryId);
    if (!files?.length) throw new BadRequestException('Elige al menos un archivo');
    for (const file of files) mimeOf(file);
    for (const file of files) await this.storeFile(tenantId, userId, entry.id, entry.documents[0], file);
    return this.entryFiles(tenantId, entryId);
  }

  async download(tenantId: string, id: string): Promise<{ buffer: Buffer; file: LedgerEntryFile }> {
    const file = await this.file(tenantId, id);
    return { file, buffer: await this.s3.getFileBuffer(file.s3_key) };
  }

  async removeFile(tenantId: string, id: string): Promise<void> {
    const file = await this.file(tenantId, id);
    await this.dataSource.getRepository(LedgerEntryFile).delete(file.id);
    await this.s3.deleteFile(file.s3_key).catch(() => undefined);
  }

  /** Pagos del mes con IVA acreditable y qué papel le falta a cada uno. */
  async refund(tenantId: string, fiscalId: string, period: string): Promise<RefundRow[]> {
    const settings = await this.setup.requireSettings(tenantId, fiscalId);
    const { from, to } = monthRange(period);
    const money = [settings.accounts.bank_transfer, settings.accounts.bank_card, settings.accounts.bank_check, settings.accounts.cash];
    const rows: Array<{
      id: string;
      type: LedgerEntryType;
      number: number | null;
      status: 'draft' | 'posted';
      date: string;
      concept: string;
      vat: string;
      paid: string;
    }> = await this.dataSource.query(
      `SELECT e.id, e.type, e.number, e.status, DATE_FORMAT(e.date, '%Y-%m-%d') AS date, e.concept,
              SUM(CASE WHEN l.account_id = ? THEN l.debit - l.credit ELSE 0 END) AS vat,
              SUM(CASE WHEN l.account_id IN (?) OR a.sat_code LIKE '101%' OR a.sat_code LIKE '102%' THEN l.credit - l.debit ELSE 0 END) AS paid
       FROM gl_entries e
       JOIN gl_entry_lines l ON l.entry_id = e.id
       JOIN gl_accounts a ON a.id = l.account_id
       WHERE e.fiscal_configuration_id = ? AND e.status <> 'cancelled' AND e.date BETWEEN ? AND ?
         AND COALESCE(e.rule_key, '') <> 'vat_settlement'
       GROUP BY e.id HAVING vat > 0 AND paid > 0 ORDER BY e.date, e.number`,
      [settings.accounts.input_vat_paid, money.filter(Boolean), fiscalId, from, to],
    );
    if (!rows.length) return [];
    const ids = rows.map((row) => row.id);
    const documents = await this.dataSource.getRepository(LedgerEntryDocument).find({ where: { entry_id: In(ids) }, order: { date: 'ASC' } });
    const byEntry = group(documents, (document) => document.entry_id);
    const [invoices, files] = await Promise.all([
      this.invoicesOf(fiscalId, documents),
      this.filesOf(tenantId, ids.map((id) => ({ entry_id: id, documents: byEntry.get(id) ?? [] }))),
    ]);
    const settled = await this.complementsOf(fiscalId, [...invoices.values()].flat().map((invoice) => invoice.uuid));

    return rows.map((row) => {
      const own = byEntry.get(row.id) ?? [];
      const found = unique(own.flatMap((document) => invoices.get(document.id) ?? []));
      const covered = own.filter((document) => invoices.get(document.id)?.length).length;
      const credit = found.filter((invoice) => invoice.payment_method === 'PPD');
      const invoice: SupportState = own.length && covered === own.length ? 'ok' : 'missing';
      const complement: SupportState = !found.length
        ? 'unknown'
        : !credit.length
          ? invoice === 'ok'
            ? 'none'
            : 'unknown'
          : credit.every((item) => settled.has(item.uuid))
            ? 'ok'
            : 'missing';
      const receipts = files.get(row.id) ?? [];
      const receipt: SupportState = receipts.length ? 'ok' : 'missing';
      return {
        entry_id: row.id,
        type: row.type,
        number: row.number,
        status: row.status,
        date: row.date,
        concept: row.concept,
        name: own[0]?.name ?? row.concept,
        rfc: own[0]?.rfc ?? null,
        paid: round2(Number(row.paid)),
        vat: round2(Number(row.vat)),
        invoice,
        complement,
        receipt,
        complete: invoice === 'ok' && (complement === 'ok' || complement === 'none') && receipt === 'ok',
        invoices: found.map(({ uuid, folio, payment_method }) => ({ uuid, folio, payment_method })),
        invoices_needed: Math.max(own.length, 1),
        files: receipts.map((file) => ({ id: file.id, file_name: file.file_name })),
      };
    });
  }

  /** Recibe juntos XML y comprobantes del banco, y acomoda cada uno donde va. */
  async receive(tenantId: string, userId: string, fiscalId: string, period: string, files: UploadedFile[]): Promise<UploadResult[]> {
    if (!files?.length) throw new BadRequestException('Elige al menos un archivo');
    const results = new Map<UploadedFile, UploadResult>();
    const name = (file: UploadedFile) => fileName(file.originalname);
    const isXml = (file: UploadedFile) => /\.xml$/i.test(file.originalname);
    // Las facturas primero: ayudan a reconocer de qué póliza es cada comprobante.
    for (const file of files.filter(isXml)) {
      try {
        results.set(file, { file: name(file), ...(await this.storeXml(tenantId, fiscalId, file.buffer.toString('utf8'))) });
      } catch (error) {
        results.set(file, { file: name(file), result: 'error', detail: messageOf(error, 'No se pudo guardar') });
      }
    }
    const receipts = files.filter((file) => !isXml(file));
    if (receipts.length) {
      const rows = await this.refund(tenantId, fiscalId, period);
      const taken = new Set(rows.filter((row) => row.receipt === 'ok').map((row) => row.entry_id));
      for (const file of receipts) {
        try {
          results.set(file, { file: name(file), ...(await this.placeReceipt(tenantId, userId, rows, taken, file)) });
        } catch (error) {
          results.set(file, { file: name(file), result: 'error', detail: messageOf(error, 'No se pudo guardar') });
        }
      }
    }
    return files.map((file) => results.get(file)!);
  }

  /** ZIP con una carpeta por pago: póliza, factura, complemento y comprobante, más la relación en Excel. */
  async zip(tenantId: string, fiscalId: string, period: string, ids: string[]): Promise<{ buffer: Buffer; filename: string }> {
    const fiscal = await this.setup.assertFiscal(tenantId, fiscalId);
    const all = await this.refund(tenantId, fiscalId, period);
    const rows = ids.length ? all.filter((row) => ids.includes(row.entry_id)) : all;
    if (!rows.length) throw new BadRequestException('No hay pagos con IVA en este mes');
    if (rows.length > MAX_ZIP) throw new BadRequestException(`Elige hasta ${MAX_ZIP} pagos a la vez`);
    const zip = new JSZip();
    const uuids = rows.flatMap((row) => row.invoices.map((invoice) => invoice.uuid));
    const [xmls, complements, purchasePdfs] = await Promise.all([
      this.xmlOf(fiscalId, uuids),
      this.complementsOf(fiscalId, uuids),
      this.purchasePdfs(fiscalId, uuids),
    ]);
    const complementXml = await this.xmlOf(fiscalId, [...new Set([...complements.values()].flat())]);

    for (let index = 0; index < rows.length; index += 6) {
      await Promise.all(
        rows.slice(index, index + 6).map((row, offset) =>
          this.addFolder(zip, tenantId, fiscal, row, index + offset + 1, { xmls, complements, complementXml, purchasePdfs }),
        ),
      );
    }
    zip.file('Relacion.xlsx', await refundExcel(fiscal, period, rows));
    const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    return { buffer, filename: `devolucion-iva-${cleanRfc(fiscal.rfc)}-${period}.zip` };
  }

  private async addFolder(
    zip: JSZip,
    tenantId: string,
    fiscal: FiscalConfiguration,
    row: RefundRow,
    position: number,
    sources: {
      xmls: Map<string, string>;
      complements: Map<string, string[]>;
      complementXml: Map<string, string>;
      purchasePdfs: Map<string, string>;
    },
  ): Promise<void> {
    const entry = await this.entries.detail(tenantId, row.entry_id);
    const folder = zip.folder(`${String(position).padStart(3, '0')} ${safe(`${entryName(row)} ${row.name}`)}`)!;
    folder.file(
      '1 Poliza.pdf',
      await entryPdf({
        company: fiscal.razon_social,
        rfc: fiscal.rfc,
        title: entryName(row),
        date: row.date,
        concept: row.concept,
        status: row.status === 'posted' ? 'Contabilizada' : 'Borrador',
        lines: entry.lines,
        documents: entry.documents,
      }),
    );
    const complements = new Set<string>();
    for (const invoice of row.invoices) {
      const label = safe(invoice.folio || invoice.uuid.slice(0, 8));
      const xml = sources.xmls.get(invoice.uuid);
      if (xml) {
        folder.file(`2 Factura ${label}.xml`, xml);
        const uploaded = sources.purchasePdfs.get(invoice.uuid);
        const pdf = uploaded
          ? await this.s3.getFileBuffer(uploaded).catch(() => null)
          : await this.invoicePdf.renderReceived(xml, fiscal).catch(() => null);
        if (pdf) folder.file(`2 Factura ${label}.pdf`, pdf);
      }
      (sources.complements.get(invoice.uuid) ?? []).forEach((uuid) => complements.add(uuid));
    }
    for (const uuid of complements) {
      const xml = sources.complementXml.get(uuid);
      if (!xml) continue;
      folder.file(`3 Complemento de pago ${uuid.slice(0, 8)}.xml`, xml);
      const pdf = await this.invoicePdf.renderReceived(xml, fiscal).catch(() => null);
      if (pdf) folder.file(`3 Complemento de pago ${uuid.slice(0, 8)}.pdf`, pdf);
    }
    const files = await this.dataSource.getRepository(LedgerEntryFile).find({ where: { id: In(row.files.map((file) => file.id)) } });
    for (const [index, file] of files.entries()) {
      const buffer = await this.s3.getFileBuffer(file.s3_key).catch(() => null);
      if (buffer) folder.file(`4 Comprobante ${index + 1} ${safe(file.file_name.replace(/\.[^.]+$/, ''))}.${extension(file.file_name)}`, buffer);
    }
  }

  private async placeReceipt(
    tenantId: string,
    userId: string,
    rows: RefundRow[],
    taken: Set<string>,
    file: UploadedFile,
  ): Promise<Omit<UploadResult, 'file'>> {
    const type = mimeOf(file);
    const lines = type === 'application/pdf' ? await pdfLines(file.buffer) : [];
    const text = lines.join('\n');
    if (!text) return { result: 'unmatched', detail: 'Es una foto o un escaneo: súbelo desde el renglón de su pago' };
    const amounts = new Set((text.match(/\d{1,3}(?:,\d{3})+\.\d{2}|\d+\.\d{2}/g) ?? []).map((value) => Number(value.replace(/,/g, ''))));
    const options = rows
      .filter((row) => !taken.has(row.entry_id) && amounts.has(row.paid))
      .map((row) => ({ row, score: commonWords(text, `${row.name} ${row.rfc ?? ''} ${row.invoices.map((item) => item.folio).join(' ')}`) }))
      .sort((a, b) => b.score - a.score);
    const chosen = options.length === 1 || (options[0] && options[0].score > options[1].score) ? options[0].row : null;
    if (!chosen) {
      return {
        result: 'unmatched',
        detail: options.length
          ? `Hay ${options.length} pagos por el mismo importe. Súbelo desde el renglón que corresponde`
          : 'Ningún pago sin comprobante tiene ese importe',
      };
    }
    const document = await this.dataSource.getRepository(LedgerEntryDocument).findOneBy({ entry_id: chosen.entry_id });
    await this.storeFile(tenantId, userId, chosen.entry_id, document, file);
    taken.add(chosen.entry_id);
    return { result: 'receipt', detail: `${entryName(chosen)} · ${chosen.name}` };
  }

  /** Guarda una factura, nota o complemento en las recibidas. Si es de otra razón social de la empresa, la deja en esa. */
  private async storeXml(tenantId: string, fiscalId: string, xml: string): Promise<Omit<UploadResult, 'file'>> {
    let summary: ReturnType<typeof summarizeReceived>;
    try {
      summary = summarizeReceived(xml);
    } catch {
      return { result: 'error', detail: 'No es el XML de una factura timbrada' };
    }
    const { receiver_rfc, ...values } = summary;
    if (!['I', 'E', 'P'].includes(values.type)) return { result: 'error', detail: 'No es una factura, nota de crédito ni complemento' };
    const companies: Array<{ id: string; rfc: string; razon_social: string }> = await this.dataSource.query(
      'SELECT id, rfc, razon_social FROM fiscal_configurations WHERE tenant_id = ?',
      [tenantId],
    );
    const owner = companies.find((company) => cleanRfc(company.rfc) === receiver_rfc);
    if (!owner) {
      const issuer = companies.find((company) => cleanRfc(company.rfc) === values.rfc);
      return {
        result: 'error',
        detail: issuer ? `La emitió ${issuer.razon_social}: es una venta, no un gasto` : `Está a nombre de ${receiver_rfc}, que no es de esta empresa`,
      };
    }
    const repo = this.dataSource.getRepository(ReceivedInvoice);
    await repo
      .createQueryBuilder()
      .insert()
      .values({ ...values, xml, tenant_id: tenantId, fiscal_configuration_id: owner.id })
      .orIgnore()
      .updateEntity(false)
      .execute();
    if (values.type === 'I') await this.linkPurchase(tenantId, owner.id, values);
    const label = `${values.name} ${values.folio}`;
    return {
      result: values.type === 'I' ? 'invoice' : values.type === 'P' ? 'complement' : 'credit_note',
      detail: owner.id === fiscalId ? label : `Es de ${owner.razon_social}: se guardó en esa razón social`,
    };
  }

  /** Liga la factura con su compra cuando solo una del proveedor tiene ese total. */
  private async linkPurchase(tenantId: string, fiscalId: string, invoice: { uuid: string; rfc: string; total: number }): Promise<void> {
    const orders: Array<{ id: string }> = await this.dataSource.query(
      `SELECT o.id FROM inv_s_purchase_order_batch o JOIN vendors v ON v.id = o.vendor_id
       WHERE o.tenant_id = ? AND o.fiscal_configuration_id = ? AND o.general_status <> 'Cancelada'
         AND UPPER(REPLACE(REPLACE(COALESCE(NULLIF(v.rfc, ''), v.tax_id, ''), ' ', ''), '-', '')) = ?
         AND ABS(COALESCE(NULLIF(o.received_total, 0), o.requested_total, 0) - ?) < 0.02
         AND NOT EXISTS (SELECT 1 FROM sat_received_invoices r WHERE r.purchase_order_id = o.id) LIMIT 2`,
      [tenantId, fiscalId, invoice.rfc, invoice.total],
    );
    if (orders.length !== 1) return;
    await this.dataSource.query(
      'UPDATE sat_received_invoices SET purchase_order_id = ? WHERE fiscal_configuration_id = ? AND uuid = ? AND purchase_order_id IS NULL',
      [orders[0].id, fiscalId, invoice.uuid],
    );
  }

  private async storeFile(
    tenantId: string,
    userId: string,
    entryId: string,
    document: { source_type: string; source_id: string } | null | undefined,
    file: UploadedFile,
  ): Promise<void> {
    const name = fileName(file.originalname);
    const type = mimeOf(file);
    const key = await this.s3.uploadEntityFile(tenantId, 'ledger_entries', entryId, 'receipts', file.buffer, name, type);
    await this.dataSource.getRepository(LedgerEntryFile).insert({
      tenant_id: tenantId,
      entry_id: entryId,
      source_type: document?.source_type ?? null,
      source_id: document?.source_id ?? null,
      file_name: name,
      s3_key: key,
      mime_type: type,
      file_size: file.buffer.length,
      uploaded_by: userId,
    });
  }

  private async file(tenantId: string, id: string): Promise<LedgerEntryFile> {
    const file = await this.dataSource.getRepository(LedgerEntryFile).findOneBy({ id, tenant_id: tenantId });
    if (!file) throw new NotFoundException('No se encontró el archivo');
    return file;
  }

  private async filesOf(
    tenantId: string,
    entries: Array<{ entry_id: string; documents: Array<{ source_type: string; source_id: string }> }>,
  ): Promise<Map<string, LedgerEntryFile[]>> {
    const sources = new Map<string, string>();
    for (const entry of entries) {
      for (const document of entry.documents) sources.set(`${document.source_type}|${document.source_id}`, entry.entry_id);
    }
    const sourceIds = [...sources.keys()].map((key) => key.split('|')[1]);
    const rows = await this.dataSource
      .getRepository(LedgerEntryFile)
      .createQueryBuilder('file')
      .where('file.tenant_id = :tenantId', { tenantId })
      .andWhere('(file.entry_id IN (:...ids) OR file.source_id IN (:...sourceIds))', {
        ids: entries.map((entry) => entry.entry_id),
        sourceIds: sourceIds.length ? sourceIds : [''],
      })
      .orderBy('file.created_at', 'ASC')
      .getMany();
    const known = new Set(entries.map((entry) => entry.entry_id));
    return group(rows, (row) => sources.get(`${row.source_type}|${row.source_id}`) ?? (known.has(row.entry_id) ? row.entry_id : ''));
  }

  /** Facturas de cada documento: por su UUID o por la compra que se pagó. */
  private async invoicesOf(fiscalId: string, documents: LedgerEntryDocument[]): Promise<Map<string, InvoiceHead[]>> {
    const uuids = documents.flatMap((document) => (document.uuid ? [document.uuid.toUpperCase()] : []));
    const payments = documents.filter((document) => document.source_type === 'vendor_payment').map((document) => document.source_id);
    const [direct, bought] = await Promise.all([
      uuids.length
        ? (this.dataSource.query(
            `SELECT uuid, folio, payment_method FROM sat_received_invoices
             WHERE fiscal_configuration_id = ? AND type = 'I' AND cancelled_at IS NULL AND uuid IN (?)`,
            [fiscalId, uuids],
          ) as Promise<InvoiceHead[]>)
        : [],
      (payments.length
        ? this.dataSource.query(
            `SELECT p.id AS payment_id, r.uuid, r.folio, r.payment_method
             FROM inv_s_purchase_order_payments p JOIN sat_received_invoices r ON r.purchase_order_id = p.purchase_order_batch_id
             WHERE p.id IN (?) AND r.fiscal_configuration_id = ? AND r.type = 'I' AND r.cancelled_at IS NULL`,
            [payments, fiscalId],
          )
        : []) as Promise<Array<InvoiceHead & { payment_id: string }>>,
    ]);
    const result = new Map<string, InvoiceHead[]>();
    for (const document of documents) {
      const own = direct.filter((row) => row.uuid === document.uuid?.toUpperCase());
      const purchase = document.source_type === 'vendor_payment' ? bought.filter((row) => row.payment_id === document.source_id) : [];
      result.set(document.id, [...own, ...purchase]);
    }
    return result;
  }

  /** Complementos de pago que mencionan cada factura. */
  private async complementsOf(fiscalId: string, uuids: string[]): Promise<Map<string, string[]>> {
    const result = new Map<string, string[]>();
    if (!uuids.length) return result;
    const rows: Array<{ invoice: string; complement: string }> = await this.dataSource.query(
      `SELECT i.uuid AS invoice, c.uuid AS complement FROM sat_received_invoices i
       JOIN sat_received_invoices c ON c.fiscal_configuration_id = i.fiscal_configuration_id AND c.type = 'P'
         AND c.rfc = i.rfc AND c.cancelled_at IS NULL AND c.xml LIKE CONCAT('%', i.uuid, '%')
       WHERE i.fiscal_configuration_id = ? AND i.uuid IN (?) AND i.payment_method = 'PPD'`,
      [fiscalId, uuids],
    );
    for (const row of rows) result.set(row.invoice, [...(result.get(row.invoice) ?? []), row.complement]);
    return result;
  }

  private async xmlOf(fiscalId: string, uuids: string[]): Promise<Map<string, string>> {
    if (!uuids.length) return new Map();
    const rows: Array<{ uuid: string; xml: string }> = await this.dataSource.query(
      'SELECT uuid, xml FROM sat_received_invoices WHERE fiscal_configuration_id = ? AND uuid IN (?)',
      [fiscalId, uuids],
    );
    return new Map(rows.map((row) => [row.uuid, row.xml]));
  }

  /** PDF del proveedor subido a la compra, si solo hay uno: es preferible al que arma el sistema. */
  private async purchasePdfs(fiscalId: string, uuids: string[]): Promise<Map<string, string>> {
    if (!uuids.length) return new Map();
    const rows: Array<{ uuid: string; file_path: string }> = await this.dataSource.query(
      `SELECT r.uuid, MAX(d.file_path) AS file_path FROM sat_received_invoices r
       JOIN inv_s_purchase_order_documents d ON d.purchase_order_batch_id = r.purchase_order_id AND d.mime_type = 'application/pdf'
       JOIN inv_s_purchase_order_document_types t ON t.id = d.document_type_id AND t.name = 'FACTURA'
       WHERE r.fiscal_configuration_id = ? AND r.uuid IN (?) GROUP BY r.uuid HAVING COUNT(*) = 1`,
      [fiscalId, uuids],
    );
    return new Map(rows.map((row) => [row.uuid, row.file_path]));
  }
}

interface InvoiceHead {
  uuid: string;
  folio: string | null;
  payment_method: string | null;
}

const unique = (rows: InvoiceHead[]): InvoiceHead[] => [...new Map(rows.map((row) => [row.uuid, row])).values()];

function group<T>(rows: T[], key: (row: T) => string): Map<string, T[]> {
  const result = new Map<string, T[]>();
  for (const row of rows) result.set(key(row), [...(result.get(key(row)) ?? []), row]);
  return result;
}

const extension = (name: string): string => /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase() ?? '';

function mimeOf(file: UploadedFile): string {
  const type = RECEIPT_TYPES[extension(file.originalname)];
  if (!type) throw new BadRequestException('El comprobante debe ser PDF, JPG, PNG o WEBP');
  return type;
}

/** Multer entrega el nombre en latin1; los acentos llegan rotos sin esto. */
const fileName = (name: string): string => Buffer.from(name, 'latin1').toString('utf8').slice(-200);

/** Nombre válido en Windows. */
const safe = (name: string): string =>
  name
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 70)
    .replace(/[. ]+$/, '');

const messageOf = (error: unknown, fallback: string): string => (error instanceof BadRequestException ? error.message : fallback);

function refundExcel(fiscal: FiscalConfiguration, period: string, rows: RefundRow[]): Promise<Buffer> {
  const label: Record<SupportState, string> = { ok: 'Sí', missing: 'Falta', none: 'No aplica', unknown: 'Falta la factura' };
  return buildStyledExcelWorkbook([
    {
      sheetName: 'Relación',
      title: 'Pagos con IVA para devolución',
      subtitle: buildExportSubtitle([`${fiscal.razon_social} · ${fiscal.rfc}`, `Periodo ${period}`]),
      columns: [
        { header: 'Fecha', key: 'date', width: 12 },
        { header: 'Póliza', key: 'entry', width: 16 },
        { header: 'Proveedor', key: 'name', width: 42 },
        { header: 'RFC', key: 'rfc', width: 16 },
        { header: 'Facturas', key: 'invoices', width: 42 },
        { header: 'Pagado', key: 'paid', width: 15, type: 'currency' },
        { header: 'IVA', key: 'vat', width: 14, type: 'currency' },
        { header: 'Factura', key: 'invoice', width: 12 },
        { header: 'Complemento', key: 'complement', width: 16 },
        { header: 'Comprobante', key: 'receipt', width: 13 },
      ],
      rows: rows.map((row) => ({
        ...row,
        date: shortDate(row.date),
        entry: entryName(row),
        rfc: row.rfc ?? '',
        invoices: row.invoices.map((invoice) => invoice.folio || invoice.uuid).join(', '),
        invoice: label[row.invoice],
        complement: label[row.complement],
        receipt: label[row.receipt],
      })),
    },
  ]);
}
