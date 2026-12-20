import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import PdfPrinter from 'pdfmake';
import * as QRCode from 'qrcode';
import * as path from 'path';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { S3Service } from '../../../common/services/s3.service';
import { DocumentLanguage } from '../../../common/enums/document-language.enum';
import {
  buildPublicInvoiceCode,
  buildSelfInvoicePortalUrl,
  withCollisionSuffix,
} from '../../../common/utils/public-invoice-code.util';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { PosSaleCollection } from '../../../entities/pos/pos-sale-collection.entity';
import { PosSalePaymentMethod } from '../../../entities/pos/pos-sale-payment-method.enum';
import { BillingBranch } from '../../../entities/billing/billing-branch.entity';
import { SalesOrderDocumentsService } from './sales-order-documents.service';
import { SalesOrderDocumentType } from '../../../entities/sales-orders/sales-order-document-type.entity';
import {
  EscPosBuilder,
  ESCPOS_CHARS_PER_LINE,
  bufferToEscPosHex,
  compactMoneyLine,
  formatMoney,
  formatUnitMoney,
  formatUsd,
  labelValueLine,
  leftLabelLines,
  productLine,
  twoColumnLine,
  wrapLines,
  observationTicketLines,
  stripInvoiceUrlLines,
} from '../utils/escpos.util';
import { cardPaymentsForResponse, cardTicketLabel } from '../../pos-shifts/utils/pos-card-payments.util';
import { transferPaymentsForResponse } from '../../pos-shifts/utils/pos-transfer-payments.util';
import { displayCashChange } from '../../pos-shifts/utils/pos-cash-payment.util';
import { invoiceMonthDeadlineLine } from '../utils/invoice-month-deadline.util';
import {
  FULL_TICKET_OPTIONS,
  PosTicketOptions,
  PosTicketSettingsRowLike,
  resolveTicketOptions,
} from '../utils/pos-ticket-options.util';

export const SALES_ORDER_TICKET_RECIBO_NAMES = ['TICKET / RECIBO', 'TICKET_RECIBO'] as const;

export interface PosReceiptResult {
  document_id: string;
  file_name: string;
  mime_type: string;
  download_url: string | null;
  escpos_base64: string;
  /** Preferir esto en QZ Tray (flavor hex). NO convertir a array de números. */
  escpos_hex: string;
  plain_text: string;
  printer_profile: string;
  /** Solo depuración / vista previa. NO enviar a impresora. */
  print_mode: 'raw_escpos_base64';
  /** Config QZ lista para `qz.print(config, [qz_raw_config])` */
  qz_raw_config: {
    type: 'raw';
    format: 'command';
    flavor: 'hex';
    data: string;
  };
  public_invoice_code: string | null;
  self_invoice_url: string | null;
}

/** Ancho útil del PDF térmico 80mm: 226.77pt menos márgenes de 10pt por lado. */
const THERMAL_PDF_CONTENT_WIDTH = 206.77;

@Injectable()
export class SalesOrderPosReceiptService {
  private readonly logger = new Logger(SalesOrderPosReceiptService.name);
  private ticketDocumentTypeIdCache: number | null = null;

  constructor(
    @InjectRepository(SalesOrder)
    private readonly salesOrderRepo: Repository<SalesOrder>,
    @InjectRepository(PosSaleCollection)
    private readonly collectionRepo: Repository<PosSaleCollection>,
    @InjectRepository(BillingBranch)
    private readonly billingBranchRepo: Repository<BillingBranch>,
    @InjectRepository(SalesOrderDocumentType)
    private readonly documentTypeRepo: Repository<SalesOrderDocumentType>,
    private readonly documentsService: SalesOrderDocumentsService,
    private readonly s3Service: S3Service,
    private readonly configService: ConfigService,
  ) {}

  async generateAndSavePosTicket(
    tenantId: string,
    salesOrderId: string,
    uploadedBy: string,
  ): Promise<PosReceiptResult> {
    const { order, collection } = await this.loadReceiptContext(tenantId, salesOrderId);
    const billingBranchId =
      order.billing_branch_id ?? order.warehouse?.billing_branch_id ?? null;
    const billingBranch = billingBranchId
      ? await this.billingBranchRepo.findOne({
          where: { id: billingBranchId },
        })
      : null;

    const publicInvoiceCode = await this.ensurePublicInvoiceCode(order, billingBranch);
    const selfInvoiceUrl = this.buildPortalUrl(publicInvoiceCode, order.customer?.email);

    const ticketOptions = await this.loadTicketOptions(
      tenantId,
      order.fiscal_configuration_id ?? order.fiscal_configuration?.id ?? null,
      billingBranchId,
    );
    const advance = await this.loadAppliedAdvance(tenantId, order);
    const plainText = this.buildPlainTextReceipt(
      order,
      collection,
      billingBranch,
      publicInvoiceCode,
      selfInvoiceUrl,
      ticketOptions,
      advance,
    );
    const escposBuffer = this.buildEscPosReceipt(plainText, ticketOptions);
    const fileName = `TICKET_RECIBO-${order.folio}.escpos`;

    const s3Key = await this.s3Service.uploadEntityFile(
      tenantId,
      'sales_orders',
      order.id,
      'TICKET_RECIBO',
      escposBuffer,
      fileName,
      'application/octet-stream',
    );

    await this.deleteExistingTickets(salesOrderId);

    const ticketDocumentTypeId = await this.resolveTicketDocumentTypeId();

    const document = await this.documentsService.uploadDocument(
      salesOrderId,
      ticketDocumentTypeId,
      fileName,
      s3Key,
      escposBuffer.length,
      'application/octet-stream',
      uploadedBy,
      DocumentLanguage.ES,
    );

    let downloadUrl: string | null = null;
    try {
      downloadUrl = await this.s3Service.getSignedUrl(s3Key, 3600);
    } catch (error) {
      this.logger.warn(`No se pudo firmar URL del ticket ${salesOrderId}: ${error}`);
    }

    return this.buildReceiptResult(
      escposBuffer,
      plainText,
      document.id,
      fileName,
      downloadUrl,
      publicInvoiceCode,
      selfInvoiceUrl,
    );
  }

  async getPosTicketPdf(
    tenantId: string,
    salesOrderId: string,
    uploadedBy: string,
  ): Promise<{ buffer: Buffer; fileName: string; generated: boolean }> {
    const order = await this.salesOrderRepo.findOne({
      where: { id: salesOrderId, tenant_id: tenantId },
    });
    if (!order) {
      throw new NotFoundException('Orden de venta no encontrada');
    }

    let generated = false;
    let receipt: PosReceiptResult;
    try {
      receipt = await this.getPosTicket(tenantId, salesOrderId);
    } catch (error) {
      if (!(error instanceof NotFoundException)) {
        throw error;
      }
      receipt = await this.generateAndSavePosTicket(tenantId, salesOrderId, uploadedBy);
      generated = true;
    }

    let text = receipt.plain_text?.trim() ?? '';
    if (!text) {
      receipt = await this.generateAndSavePosTicket(tenantId, salesOrderId, uploadedBy);
      text = receipt.plain_text?.trim() || 'Ticket sin contenido';
      generated = true;
    }

    // Del ESC/POS guardado salen también las alineaciones (encabezado, gracias y QR centrados).
    let styledText = '';
    try {
      styledText = receipt.escpos_base64
        ? this.extractStyledTextFromEscPos(Buffer.from(receipt.escpos_base64, 'base64'))
        : '';
    } catch {
      styledText = '';
    }
    const buffer = await this.renderThermalPdf(styledText || text, receipt.self_invoice_url);
    const safeFolio = String(order.folio || salesOrderId).replace(/[^\w.-]+/g, '_');
    return { buffer, fileName: `TICKET-${safeFolio}.pdf`, generated };
  }

  async getPosTicketRawBuffer(
    tenantId: string,
    salesOrderId: string,
  ): Promise<{ buffer: Buffer; fileName: string }> {
    const order = await this.salesOrderRepo.findOne({
      where: { id: salesOrderId, tenant_id: tenantId },
    });
    if (!order) {
      throw new NotFoundException('Orden de venta no encontrada');
    }

    const ticketDoc = await this.findExistingTicket(salesOrderId);
    if (!ticketDoc) {
      throw new NotFoundException('Ticket de recibo no generado para esta orden');
    }

    const buffer = await this.s3Service.getFileBuffer(ticketDoc.file_path);
    return { buffer, fileName: ticketDoc.document_name };
  }

  async getPosTicket(tenantId: string, salesOrderId: string): Promise<PosReceiptResult> {
    const order = await this.salesOrderRepo.findOne({
      where: { id: salesOrderId, tenant_id: tenantId },
      relations: ['customer'],
    });
    if (!order) {
      throw new NotFoundException('Orden de venta no encontrada');
    }

    const ticketDoc = await this.findExistingTicket(salesOrderId);
    if (!ticketDoc) {
      throw new NotFoundException('Ticket de recibo no generado para esta orden');
    }

    return this.buildReceiptResultFromDocument(order, ticketDoc);
  }

  /** Reimprimir ticket guardado — no crea ni reemplaza documentos. */
  async reprintPosTicket(tenantId: string, salesOrderId: string): Promise<PosReceiptResult> {
    return this.getPosTicket(tenantId, salesOrderId);
  }

  /** Regenerar ticket — elimina el anterior y crea uno nuevo. */
  async regeneratePosTicket(
    tenantId: string,
    salesOrderId: string,
    uploadedBy: string,
  ): Promise<PosReceiptResult> {
    this.logger.warn(
      `[TEMP] Regenerando ticket POS ${salesOrderId} por usuario ${uploadedBy}`,
    );
    return this.generateAndSavePosTicket(tenantId, salesOrderId, uploadedBy);
  }

  /** Regenerar ticket solo si ya existe (p. ej. al actualizar observaciones). */
  async refreshTicketIfExists(
    tenantId: string,
    salesOrderId: string,
    uploadedBy: string,
  ): Promise<void> {
    const ticketDoc = await this.findExistingTicket(salesOrderId);
    if (!ticketDoc) {
      return;
    }
    await this.generateAndSavePosTicket(tenantId, salesOrderId, uploadedBy);
  }

  private buildReceiptResult(
    escposBuffer: Buffer,
    plainText: string,
    documentId: string,
    fileName: string,
    downloadUrl: string | null,
    publicInvoiceCode: string | null = null,
    selfInvoiceUrl: string | null = null,
  ): PosReceiptResult {
    const escposHex = bufferToEscPosHex(escposBuffer);
    return {
      document_id: documentId,
      file_name: fileName,
      mime_type: 'application/octet-stream',
      download_url: downloadUrl,
      escpos_base64: escposBuffer.toString('base64'),
      escpos_hex: escposHex,
      plain_text: this.stripStyleMarkers(plainText),
      printer_profile: 'bixolon-srp-330iii-escpos-80mm',
      print_mode: 'raw_escpos_base64',
      public_invoice_code: publicInvoiceCode,
      self_invoice_url: selfInvoiceUrl,
      qz_raw_config: {
        type: 'raw',
        format: 'command',
        flavor: 'hex',
        data: escposHex,
      },
    };
  }

  private async buildReceiptResultFromDocument(
    order: SalesOrder,
    ticketDoc: {
      id: string;
      document_name: string;
      file_path: string;
      path?: string | null;
    },
  ): Promise<PosReceiptResult> {
    const publicInvoiceCode = order.public_invoice_code ?? null;
    const selfInvoiceUrl = publicInvoiceCode
      ? this.buildPortalUrl(publicInvoiceCode, order.customer?.email)
      : null;
    let plainText = '';
    try {
      const buffer = await this.s3Service.getFileBuffer(ticketDoc.file_path);
      plainText = this.extractPlainTextFromEscPos(buffer);
      return this.buildReceiptResult(
        buffer,
        plainText,
        ticketDoc.id,
        ticketDoc.document_name,
        ticketDoc.path ?? null,
        publicInvoiceCode,
        selfInvoiceUrl,
      );
    } catch (error) {
      this.logger.warn(`Error leyendo ticket ${order.id}: ${error}`);
    }

    return this.buildReceiptResult(
      Buffer.alloc(0),
      plainText,
      ticketDoc.id,
      ticketDoc.document_name,
      ticketDoc.path ?? null,
      publicInvoiceCode,
      selfInvoiceUrl,
    );
  }

  private async renderThermalPdf(
    plainText: string,
    selfInvoiceUrl?: string | null,
  ): Promise<Buffer> {
    const qrUrl =
      selfInvoiceUrl?.trim() ||
      this.findInvoiceUrl(plainText.split(/\r?\n/).map((line) => line.replace(/^![A-Z]+!/, '')));
    // El PDF lleva solo el QR, sin el link escrito.
    const lines = stripInvoiceUrlLines(plainText).split(/\r?\n/);
    const qrImage = qrUrl
      ? await QRCode.toDataURL(qrUrl, {
          errorCorrectionLevel: 'M',
          margin: 1,
          width: 320,
        })
      : null;
    const content = this.buildThermalPdfContent(lines, qrUrl, qrImage);
    const lineHeight = 10;
    const qrBlock = qrImage ? 148 : 0;
    const width = 226.77;
    const height = Math.max(360, 36 + lines.length * lineHeight + qrBlock);
    const printer = new PdfPrinter({
      Roboto: {
        normal: path.join(process.cwd(), 'src/_public/fonts/Roboto-Regular.ttf'),
        bold: path.join(process.cwd(), 'src/_public/fonts/Roboto-Bold.ttf'),
        italics: path.join(process.cwd(), 'src/_public/fonts/Roboto-Italic.ttf'),
        bolditalics: path.join(process.cwd(), 'src/_public/fonts/Roboto-BoldItalic.ttf'),
      },
    });

    return new Promise<Buffer>((resolve, reject) => {
      try {
        const pdfDoc = printer.createPdfKitDocument({
          pageSize: { width, height },
          pageMargins: [10, 12, 10, 12],
          defaultStyle: { font: 'Roboto', fontSize: 7.5 },
          content,
        });
        const chunks: Buffer[] = [];
        pdfDoc.on('data', (chunk: Buffer) => chunks.push(chunk));
        pdfDoc.on('end', () => resolve(Buffer.concat(chunks)));
        pdfDoc.on('error', reject);
        pdfDoc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  private buildThermalPdfContent(
    lines: string[],
    qrUrl: string | null,
    qrImage: string | null,
  ): any[] {
    const content: any[] = [];
    let qrPlaced = false;
    for (const rawLine of lines) {
      const style = /^!([A-Z]+)!/.exec(rawLine)?.[1] ?? '';
      const line = style ? rawLine.slice(style.length + 2) : rawLine;
      if (style && style !== 'N' && style !== 'QR') {
        const centered = style !== 'R';
        content.push({
          text: line.trim() || ' ',
          alignment: centered ? 'center' : 'right',
          bold: style === 'H' || style === 'CB',
          fontSize: style === 'H' ? 10.5 : style === 'S' ? 6.8 : 7.5,
          margin: style === 'H' ? [0, 1, 0, 1] : [0, 0, 0, 0],
        });
        if (qrImage && qrUrl && !qrPlaced && /Escanea el QR/i.test(line)) {
          content.push({ image: qrImage, width: 132, alignment: 'center', margin: [0, 6, 0, 6] });
          qrPlaced = true;
        }
        continue;
      }
      // Renglones con columnas («NOMBRE   55  $458.89  $25,238.95»): la letra del PDF no es
      // monoespaciada, así que van en columnas y el importe nunca se parte.
      const segments = line.trim().length ? line.trim().split(/\s{2,}/) : [];
      // Separadores («-----», «=====»): raya a todo el ancho; con letra proporcional los guiones quedaban cortos.
      if (/^\s*([-=_*])\1{7,}\s*$/.test(line)) {
        content.push({
          canvas: [{ type: 'line', x1: 0, y1: 4, x2: THERMAL_PDF_CONTENT_WIDTH, y2: 4, lineWidth: 0.6, dash: { length: 2, space: 1.5 } }],
          margin: [0, 0, 0, 2],
        });
        continue;
      }
      if (segments.length >= 2 && !/^\s{6,}/.test(line)) {
        content.push({
          columns: segments.map((segment, index) =>
            index === 0
              ? { text: segment, width: '*' }
              : { text: segment, width: 'auto', alignment: 'right', margin: [6, 0, 0, 0] },
          ),
          fontSize: 7.5,
        });
      } else {
        content.push({
          text: line.length ? line : ' ',
          fontSize: 7.5,
          margin: [0, 0, 0, 0],
        });
      }
      if (qrImage && qrUrl && !qrPlaced && /Escanea el QR/i.test(line)) {
        content.push({
          image: qrImage,
          width: 132,
          alignment: 'center',
          margin: [0, 6, 0, 6],
        });
        qrPlaced = true;
      }
    }
    if (qrImage && !qrPlaced) {
      content.push({
        image: qrImage,
        width: 132,
        alignment: 'center',
        margin: [0, 6, 0, 4],
      });
    }
    return content;
  }

  private findInvoiceUrl(lines: string[]): string | null {
    for (let index = 0; index < lines.length; index += 1) {
      const start = lines[index].trim();
      if (!/^https?:\/\//i.test(start)) {
        continue;
      }
      let url = start;
      for (let next = index + 1; next < lines.length; next += 1) {
        const part = lines[next].trim();
        if (!part || /\s/.test(part) || !/^[A-Za-z0-9\-._~:/?#\[\]@!$&'()*+,;=%]+$/.test(part)) {
          break;
        }
        url += part;
      }
      return url;
    }
    return null;
  }

  private isInvoiceUrlStart(line: string, qrUrl: string): boolean {
    const text = line.trim();
    return text.startsWith('http') && (qrUrl.startsWith(text) || text.startsWith(qrUrl));
  }

  private async findExistingTicket(salesOrderId: string) {
    const documents = await this.documentsService.getDocuments(salesOrderId);
    const ticketTypeId = await this.resolveTicketDocumentTypeId();
    const byType = documents.find((doc) => Number(doc.document_type_id) === ticketTypeId);
    if (byType) return byType;
    const byName = documents.find((doc) =>
      SALES_ORDER_TICKET_RECIBO_NAMES.includes(
        doc.document_type_name as (typeof SALES_ORDER_TICKET_RECIBO_NAMES)[number],
      ),
    );
    if (byName) return byName;
    return (
      documents.find((doc) => {
        const type = String(doc.document_type_name || '').toUpperCase();
        const file = String(doc.document_name || doc.file_name || '').toUpperCase();
        return type.includes('TICKET') || file.startsWith('TICKET_RECIBO');
      }) ?? null
    );
  }

  private async resolveTicketDocumentTypeId(): Promise<number> {
    if (this.ticketDocumentTypeIdCache != null) {
      return this.ticketDocumentTypeIdCache;
    }

    for (const name of SALES_ORDER_TICKET_RECIBO_NAMES) {
      const found = await this.documentTypeRepo.findOne({ where: { name } });
      if (found) {
        this.ticketDocumentTypeIdCache = found.id;
        return found.id;
      }
    }

    const created = await this.documentTypeRepo.save(
      this.documentTypeRepo.create({
        name: 'TICKET / RECIBO',
        description: 'Ticket térmico ESC/POS de cobro POS',
      }),
    );
    this.ticketDocumentTypeIdCache = created.id;
    this.logger.log(`Tipo de documento TICKET / RECIBO creado con id ${created.id}`);
    return created.id;
  }

  private async loadReceiptContext(tenantId: string, salesOrderId: string) {
    const order = await this.salesOrderRepo
      .createQueryBuilder('so')
      .where('so.id = :id AND so.tenant_id = :tenantId', { id: salesOrderId, tenantId })
      .leftJoinAndSelect('so.fiscal_configuration', 'fiscal_configuration')
      .leftJoinAndSelect('so.billing_branch', 'billing_branch')
      .leftJoinAndSelect('so.warehouse', 'warehouse')
      .leftJoinAndSelect('so.customer', 'customer')
      .leftJoinAndSelect('so.seller_user', 'seller_user')
      .leftJoinAndSelect('so.collected_by_user', 'collected_by_user')
      .leftJoinAndSelect('so.line_items', 'line_items')
      .leftJoinAndSelect('line_items.product', 'product')
      .leftJoinAndSelect('line_items.product_uom', 'product_uom')
      .leftJoinAndSelect('product_uom.uom', 'uom')
      .leftJoinAndSelect('line_items.product_discount', 'product_discount')
      .leftJoinAndSelect('so.global_discount', 'global_discount')
      .getOne();

    if (!order) {
      throw new NotFoundException('Orden de venta no encontrada');
    }

    const collection = await this.collectionRepo.findOne({
      where: { sales_order_id: salesOrderId },
      relations: ['collected_by_user'],
    });
    if (!collection) {
      throw new NotFoundException('Cobro no encontrado para generar ticket');
    }

    return { order, collection };
  }

  private async deleteExistingTickets(salesOrderId: string): Promise<void> {
    const documents = await this.documentsService.getDocuments(salesOrderId);
    const ticketTypeId = await this.resolveTicketDocumentTypeId();
    for (const doc of documents) {
      const isTicket =
        Number(doc.document_type_id) === ticketTypeId ||
        SALES_ORDER_TICKET_RECIBO_NAMES.includes(
          doc.document_type_name as (typeof SALES_ORDER_TICKET_RECIBO_NAMES)[number],
        );
      if (isTicket) {
        await this.documentsService.deleteDocument(doc.id);
      }
    }
  }

  /** Qué lleva el ticket (sucursal → razón social → organización → completo). Sin tabla: completo. */
  private async loadTicketOptions(
    tenantId: string,
    fiscalConfigurationId: string | null,
    billingBranchId: string | null,
  ): Promise<PosTicketOptions> {
    try {
      const rows: PosTicketSettingsRowLike[] = await this.salesOrderRepo.query(
        `SELECT fiscal_configuration_id, billing_branch_id, options
           FROM pos_ticket_settings WHERE tenant_id = ?`,
        [tenantId],
      );
      return resolveTicketOptions(rows, fiscalConfigurationId, billingBranchId);
    } catch (error) {
      this.logger.warn(`Configuración de ticket no disponible; se imprime completo: ${error}`);
      return { ...FULL_TICKET_OPTIONS };
    }
  }

  /** Anticipo timbrado que se descontó de esta venta (folio de la cotización y monto con IVA). */
  private async loadAppliedAdvance(
    tenantId: string,
    order: SalesOrder,
  ): Promise<{ folio: string; total: number } | null> {
    if (!order.advance_invoice_id) return null;
    const rows: Array<{ folio: string | null; total: string | number }> = await this.salesOrderRepo.manager.query(
      `SELECT folio, total FROM electronic_invoices
        WHERE id = ? AND tenant_id = ? AND stamp_status IN ('stamped', 'cancel_pending', 'cancel_error')
        LIMIT 1`,
      [order.advance_invoice_id, tenantId],
    );
    const row = rows[0];
    const total = Number(row?.total ?? 0);
    return row && total > 0 ? { folio: row.folio || '', total } : null;
  }

  private buildPlainTextReceipt(
    order: SalesOrder,
    collection: PosSaleCollection,
    billingBranch: BillingBranch | null,
    publicInvoiceCode: string,
    selfInvoiceUrl: string,
    opts: PosTicketOptions = FULL_TICKET_OPTIONS,
    advance: { folio: string; total: number } | null = null,
  ): string {
    const lines: string[] = [];
    const fiscal = order.fiscal_configuration;
    const businessName =
      opts.header_text.trim() || order.fiscal_razon_social || fiscal?.razon_social || 'EMPRESA';
    const rfc = fiscal?.rfc ?? '';
    const address = this.formatBranchAddress(billingBranch, order);
    const soldAt = collection.created_at ?? order.updated_at ?? new Date();

    for (const headerLine of wrapLines(businessName.toUpperCase(), Math.floor(ESCPOS_CHARS_PER_LINE / 2))) {
      lines.push(`!H!${headerLine}`);
    }
    if (rfc && opts.show_rfc) lines.push(`!H!${rfc}`);
    if (opts.show_date) lines.push(`!C!${this.formatDateTime(soldAt)}`);
    if (address && opts.show_address) {
      for (const addressLine of wrapLines(address.toUpperCase(), ESCPOS_CHARS_PER_LINE)) {
        lines.push(`!S!${addressLine}`);
      }
    }
    const branchPhone = this.formatBranchPhone(billingBranch);
    if (branchPhone && opts.show_phone) {
      lines.push(`!S!TEL: ${branchPhone.toUpperCase()}`);
    }
    // Orden en USD: los importes se guardan en MXN; el ticket los muestra en dólares al T.C. de la orden.
    const usdRate = Number(order.exchange_rate) || 0;
    const inUsd = order.currency === 'USD' && usdRate > 0;
    const toDoc = (mxn: number) => (inUsd ? Math.round((mxn / usdRate) * 100) / 100 : mxn);
    const money = (mxn: number) => (inUsd ? formatUsd(toDoc(mxn)) : formatMoney(mxn));
    const lineMoney = (mxn: number) => formatMoney(toDoc(mxn));
    const unitMoney = (mxn: number) => formatUnitMoney(inUsd ? mxn / usdRate : mxn);

    lines.push('');
    if (inUsd) {
      lines.push(`!N!${compactMoneyLine('Moneda:', `USD  T.C. ${usdRate.toFixed(4)}`)}`);
    }
    if (opts.show_column_headers) {
      lines.push(
        opts.show_quantity_price
          ? `!N!${productLine('DESCRIPCION', 'CANT.', 'PRECIO', 'TOTAL', ESCPOS_CHARS_PER_LINE)}`
          : `!N!${compactMoneyLine('DESCRIPCION', 'TOTAL')}`,
      );
    }

    let totalQty = 0;
    let subtotalBeforeDiscount = 0;
    let totalLineDiscountAmount = 0;
    let productDiscountAmount = 0;
    let priceDiscountAmount = 0;

    for (const item of order.line_items ?? []) {
      const qty = Number(item.quantity) || 0;
      const unitPrice = Number(item.unit_price) || 0;
      const discountUnit = Number(item.discount_unit) || 0;
      const lineSubtotal = qty * unitPrice;
      const lineDiscount = discountUnit * qty;
      const lineTotal = lineSubtotal - lineDiscount;
      totalQty += qty;
      subtotalBeforeDiscount += lineSubtotal;
      totalLineDiscountAmount += lineDiscount;

      const description = (item.product?.name ?? 'PRODUCTO').toUpperCase();
      if (opts.show_quantity_price) {
        lines.push(
          `!N!${productLine(
            description,
            this.formatQuantity(qty),
            unitMoney(unitPrice),
            lineMoney(lineTotal),
            ESCPOS_CHARS_PER_LINE,
          )}`,
        );
      } else {
        // Corto: nombre (con cantidad si es más de 1) y el importe del renglón.
        const label = qty === 1 ? description : `${this.formatQuantity(qty)} ${description}`;
        lines.push(`!N!${compactMoneyLine(label, money(lineTotal))}`);
      }

      if (lineDiscount > 0) {
        const pct = Number(item.discount_percentage) || 0;
        let discountLabel: string;
        if (item.product_discount?.name) {
          productDiscountAmount += lineDiscount;
          discountLabel = `DESC PROD: ${item.product_discount.name.toUpperCase()}`;
        } else if (pct > 0) {
          priceDiscountAmount += lineDiscount;
          const shown = Math.round(pct * 100) / 100;
          const pctLabel = Number.isInteger(shown)
            ? String(shown)
            : shown.toFixed(2).replace(/\.?0+$/, '');
          discountLabel = `DESC. PRECIO ${pctLabel}%`;
        } else {
          productDiscountAmount += lineDiscount;
          discountLabel = 'DESCUENTO';
        }
        if (opts.show_totals_breakdown || opts.show_quantity_price) {
          lines.push(`!N!${compactMoneyLine(`  ${discountLabel}`, `-${money(lineDiscount)}`)}`);
        }
      }
    }

    const globalDiscountAmount = Number(order.global_discount_amount) || 0;
    // Con anticipo el cobro es solo la diferencia: el ticket muestra el total de la venta, el anticipo y lo que se pagó hoy.
    const orderTotal = advance
      ? Number(order.total) || 0
      : Number(collection.order_total_mxn) || Number(order.total) || 0;
    const lineCount = order.line_items?.length ?? 0;

    lines.push('');
    if (!opts.show_totals_breakdown) {
      // Corto: solo el total (y el descuento global si lo hubo, para que la suma cuadre).
      if (globalDiscountAmount > 0) {
        lines.push(`!N!${compactMoneyLine('Descuento:', `-${money(globalDiscountAmount)}`)}`);
      }
      // Si la venta lleva IVA se muestra, para que los precios y el total cuadren.
      const ivaTotal = Number(order.iva_total) || 0;
      if (ivaTotal > 0.004) {
        lines.push(`!N!${compactMoneyLine('IVA:', money(ivaTotal))}`);
      }
      lines.push(`!N!${compactMoneyLine('Total:', inUsd ? formatUsd(toDoc(orderTotal)) : formatMoney(orderTotal))}`);
    }
    if (opts.show_totals_breakdown) {
      lines.push(`!N!${compactMoneyLine('Subtotal:', money(subtotalBeforeDiscount))}`);
      lines.push(
        `!N!${compactMoneyLine('Descuento:', `-${money(totalLineDiscountAmount + globalDiscountAmount)}`)}`,
      );
      if (productDiscountAmount > 0) {
        lines.push(
          `!N!${compactMoneyLine('  Desc. por producto:', `-${money(productDiscountAmount)}`)}`,
        );
      }
      if (priceDiscountAmount > 0) {
        lines.push(
          `!N!${compactMoneyLine('  Desc. en precio:', `-${money(priceDiscountAmount)}`)}`,
        );
      }
      if (globalDiscountAmount > 0) {
        const globalLabel = order.global_discount?.name
          ? `Desc. global (${order.global_discount.name})`
          : 'Desc. global';
        lines.push(`!N!${compactMoneyLine(`  ${globalLabel}:`, `-${money(globalDiscountAmount)}`)}`);
      }
      if (inUsd) {
        // IVA = total − (subtotal − descuentos) para que la suma en USD cuadre al centavo.
        const totalUsd = toDoc(orderTotal);
        const netUsd =
          toDoc(subtotalBeforeDiscount) - toDoc(totalLineDiscountAmount + globalDiscountAmount);
        lines.push(`!N!${compactMoneyLine('IVA:', formatUsd(Math.round((totalUsd - netUsd) * 100) / 100))}`);
        lines.push(`!N!${compactMoneyLine('Total:', formatUsd(totalUsd))}`);
        lines.push(`!N!${compactMoneyLine('Equivale a:', `${formatMoney(orderTotal)} MXN`)}`);
      } else {
        lines.push(
          `!N!${compactMoneyLine('IVA:', formatMoney(Number(order.iva_total) || 0))}`,
        );
        lines.push(`!N!${compactMoneyLine('Total:', formatMoney(orderTotal))}`);
      }
    }
    if (advance) {
      const label = advance.folio ? `Anticipo ${advance.folio}:` : 'Anticipo:';
      lines.push(`!N!${compactMoneyLine(label, `-${money(advance.total)}`)}`);
      lines.push(
        `!N!${compactMoneyLine('A pagar:', money(Math.max(0, Number((orderTotal - advance.total).toFixed(2)))))}`,
      );
    }
    if (opts.show_payments) {
      lines.push(`!N!${'-'.repeat(ESCPOS_CHARS_PER_LINE)}`);
      lines.push(...this.buildPaymentLines(collection, inUsd ? usdRate : null).map((line) => `!N!${line}`));
    }
    if (opts.show_payments || opts.show_counts) {
      lines.push(`!N!${'-'.repeat(ESCPOS_CHARS_PER_LINE)}`);
    }
    if (opts.show_counts) {
      lines.push(
        `!N!${twoColumnLine(
          `Renglones: ${lineCount}`,
          `Cantidad: ${this.formatQuantity(totalQty)}`,
        )}`,
      );
    }
    if (opts.show_sale_info || opts.show_customer) lines.push('');
    if (opts.show_sale_info) {
      this.pushFooterLines(lines, 'No. Caja:', '1');
      this.pushFooterLines(lines, 'Recibo No:', publicInvoiceCode);
      this.pushFooterLines(lines, 'Por:', 'RECIBO AL PUBLICO EN GENERAL');
      this.pushFooterLines(lines, 'Cajero(a):', this.formatUserName(collection.collected_by_user));
      this.pushFooterLines(lines, 'Lo atendio:', this.formatUserName(order.seller_user));
    }
    if (opts.show_customer) {
      this.pushFooterLines(lines, 'Cliente:', this.formatCustomerName(order));
      if (order.walk_in_phone) {
        this.pushFooterLines(lines, 'Tel:', order.walk_in_phone);
      }
      if (order.walk_in_rfc) {
        this.pushFooterLines(lines, 'RFC:', order.walk_in_rfc);
      }
    }
    const observationLines = opts.show_notes ? observationTicketLines(order.notes) : [];
    if (observationLines.length) {
      lines.push('');
      for (const observationLine of observationLines) {
        lines.push(`!N!${observationLine}`);
      }
    }
    const footerLines = opts.footer_text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (footerLines.length) {
      lines.push('');
      for (const footerLine of footerLines) {
        for (const part of wrapLines(footerLine.toUpperCase(), ESCPOS_CHARS_PER_LINE)) {
          lines.push(`!CB!${part}`);
        }
      }
    }
    if (opts.show_invoice_qr) {
      lines.push('');
      lines.push('!CB!FACTURA TU COMPRA');
      lines.push(`!CB!${invoiceMonthDeadlineLine(soldAt)}`);
      // Solo el QR: el link escrito no se puede teclear y ocupaba 3 renglones.
      lines.push('!C!Escanea el QR para facturar');
      lines.push(`!QR!${selfInvoiceUrl}`);
      lines.push(`!C!Folio: ${publicInvoiceCode}`);
    }

    return lines.join('\n');
  }

  private pushFooterLines(lines: string[], label: string, value: string): void {
    for (const part of leftLabelLines(label, value)) {
      lines.push(`!N!${part}`);
    }
  }

  /**
   * Ticket de corte de venta directa: encabezado de la configuración de tickets (nombre del negocio)
   * y el cuerpo ya armado con marcas de estilo. Devuelve el ESC/POS en base64.
   */
  async buildCorteTicketBase64(
    tenantId: string,
    fiscalConfigurationId: string | null,
    billingBranchId: string | null,
    bodyLines: string[],
    fallbackName: string,
  ): Promise<string> {
    const opts = await this.loadTicketOptions(tenantId, fiscalConfigurationId, billingBranchId);
    const businessName = opts.header_text.trim() || fallbackName || 'EMPRESA';
    const lines = [
      ...wrapLines(businessName.toUpperCase(), Math.floor(ESCPOS_CHARS_PER_LINE / 2)).map((line) => `!H!${line}`),
      ...bodyLines,
    ];
    return this.buildEscPosReceipt(lines.join('\n'), opts).toString('base64');
  }

  private buildEscPosReceipt(
    plainText: string,
    opts: Pick<PosTicketOptions, 'text_bold' | 'text_tall'> = FULL_TICKET_OPTIONS,
  ): Buffer {
    const builder = new EscPosBuilder().initialize();

    for (const rawLine of plainText.split('\n')) {
      if (!rawLine) {
        builder.textLine('');
        continue;
      }

      const { style, text } = this.parseStyleLine(rawLine);
      switch (style) {
        case 'H':
          builder
            .align('center')
            .selectFontA()
            .characterSizeDouble()
            .bold(true)
            .textLine(text)
            .bold(false)
            .characterSizeNormal()
            .align('left');
          break;
        case 'S':
          builder
            .align('center')
            .selectFontB()
            .characterSizeNormal()
            .bold(false)
            .textLine(text)
            .selectFontA()
            .align('left');
          break;
        case 'C':
          builder
            .align('center')
            .selectFontA()
            .characterSizeNormal()
            .bold(opts.text_bold)
            .textLine(text)
            .bold(false)
            .align('left');
          break;
        case 'CB':
          builder
            .align('center')
            .selectFontA()
            .characterSizeNormal()
            .bold(true)
            .textLine(text)
            .bold(false)
            .align('left');
          break;
        case 'QR':
          if (text) {
            builder.align('center').qr(text, 5).textLine('').align('left');
          }
          break;
        default:
          builder.align('left').selectFontA().characterSizeNormal().bold(opts.text_bold);
          // Letra alta: doble alto con el mismo ancho, así no se pierden las 48 columnas.
          if (opts.text_tall) builder.raw([0x1d, 0x21, 0x01]);
          builder.textLine(text);
          if (opts.text_tall) builder.characterSizeNormal();
          if (opts.text_bold) builder.bold(false);
      }
    }

    return builder.cut(true).build();
  }

  private parseStyleLine(line: string): { style: string; text: string } {
    const match = line.match(/^!([A-Z]+)!(.*)$/);
    if (match) {
      return { style: match[1], text: match[2] };
    }
    return { style: 'N', text: line };
  }

  private stripStyleMarkers(text: string): string {
    return text.replace(/^![A-Z]+!/gm, '');
  }

  private buildPaymentLines(collection: PosSaleCollection, documentUsdRate: number | null = null): string[] {
    const lines: string[] = [];
    const cashMxn = Number(collection.amount_cash_mxn) || 0;
    const cashUsd = Number(collection.amount_cash_usd) || 0;
    const transferMxn = Number(collection.amount_transfer_mxn) || 0;
    const cardMxn = Number(collection.amount_card_mxn) || 0;
    const checkMxn = Number(collection.amount_check_mxn) || 0;
    const checkUsd = Number(collection.amount_check_usd) || 0;
    const changeMxn = Number(collection.change_cash_mxn) || 0;
    const changeUsd = Number(collection.change_cash_usd) || 0;
    const changeShown = displayCashChange(
      changeMxn,
      changeUsd,
      Number(collection.usd_exchange_rate) || 0,
    );
    const receivedMxn =
      Number(collection.received_cash_mxn) || (cashMxn > 0 ? cashMxn + changeMxn : 0);
    const receivedUsd =
      Number(collection.received_cash_usd) || (cashUsd > 0 ? cashUsd + changeUsd : 0);

    lines.push(
      compactMoneyLine('Recibido Pesos:', formatMoney(receivedMxn)),
    );
    lines.push(
      compactMoneyLine('Recibido Dolares:', formatUsd(receivedUsd)),
    );

    if (collection.payment_method === PosSalePaymentMethod.CARD && cardMxn > 0) {
      const cards = cardPaymentsForResponse(
        collection.card_payments,
        cardMxn,
        collection.card_reference,
        collection.card_kind,
      );
      const label = cardTicketLabel(cards[0]?.card_kind ?? collection.card_kind, 0, false);
      lines.push(compactMoneyLine(`${label}:`, formatMoney(cardMxn)));
    } else if (collection.payment_method === PosSalePaymentMethod.TRANSFER && transferMxn > 0) {
      lines.push(...transferTicketLines(collection, transferMxn));
    } else if (collection.payment_method === PosSalePaymentMethod.CHECK && (checkMxn > 0 || checkUsd > 0)) {
      if (checkMxn > 0) lines.push(compactMoneyLine('Cheque:', formatMoney(checkMxn)));
      if (checkUsd > 0) lines.push(compactMoneyLine('Cheque USD:', formatUsd(checkUsd)));
    } else if (collection.payment_method === PosSalePaymentMethod.CREDIT) {
      const creditMxn = Number(collection.amount_credit_mxn) || 0;
      if (creditMxn > 0) {
        lines.push(
          compactMoneyLine(
            'Credito:',
            documentUsdRate
              ? formatUsd(Math.round((creditMxn / documentUsdRate) * 100) / 100)
              : formatMoney(creditMxn),
          ),
        );
      }
    } else if (collection.payment_method === PosSalePaymentMethod.MIXED) {
      if (transferMxn > 0) lines.push(...transferTicketLines(collection, transferMxn));
      const cardPayments = cardPaymentsForResponse(
        collection.card_payments,
        cardMxn,
        collection.card_reference,
        collection.card_kind,
      );
      if (cardPayments.length > 1) {
        cardPayments.forEach((payment, index) => {
          const label = cardTicketLabel(payment.card_kind, index, true);
          lines.push(compactMoneyLine(`${label}:`, formatMoney(payment.amount_mxn)));
        });
      } else if (cardMxn > 0) {
        const label = cardTicketLabel(cardPayments[0]?.card_kind ?? collection.card_kind, 0, false);
        lines.push(compactMoneyLine(`${label}:`, formatMoney(cardMxn)));
      }
      if (checkMxn > 0) {
        lines.push(compactMoneyLine('Cheque:', formatMoney(checkMxn)));
      }
      if (checkUsd > 0) {
        lines.push(compactMoneyLine('Cheque USD:', formatUsd(checkUsd)));
      }
    }

    lines.push(...payerTicketLines(collection));
    lines.push(compactMoneyLine('Cambio Pesos:', formatMoney(changeShown.mxn)));
    lines.push(compactMoneyLine('Cambio Dolares:', formatUsd(changeShown.usd)));

    return lines;
  }

  private formatBranchAddress(
    billingBranch: BillingBranch | null,
    order: SalesOrder,
  ): string {
    if (billingBranch) {
      return [billingBranch.address, billingBranch.city, billingBranch.state]
        .filter(Boolean)
        .join(', ');
    }
    const warehouse = order.warehouse;
    if (!warehouse) return '';
    return [warehouse.street, warehouse.city, warehouse.state].filter(Boolean).join(', ');
  }

  private formatBranchPhone(billingBranch: BillingBranch | null): string {
    const phone = billingBranch?.phone?.trim();
    return phone || '';
  }

  private formatCustomerName(order: SalesOrder): string {
    const walkInName = order.walk_in_name?.trim();
    if (walkInName) {
      return walkInName.toUpperCase();
    }
    const customer = order.customer;
    if (!customer) return 'MOSTRADOR';
    if (customer.company_name) return customer.company_name.toUpperCase();
    const fullName = [customer.name, customer.lastname].filter(Boolean).join(' ').trim();
    if (fullName) return fullName.toUpperCase();
    if (customer.fiscal_razon_social) return customer.fiscal_razon_social.toUpperCase();
    return 'MOSTRADOR';
  }

  private formatUserName(user?: { first_name?: string | null; last_name?: string | null } | null): string {
    if (!user) return 'N/A';
    return [user.first_name, user.last_name].filter(Boolean).join(' ').trim().toUpperCase() || 'N/A';
  }

  /** Fecha del ticket con hora de 12 h: «15 dic 2026, 4:06 pm». */
  private formatDateTime(date: Date): string {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Tijuana',
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).formatToParts(new Date(date));
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    const month = months[Number(get('month')) - 1] ?? '';
    return `${get('day')} ${month} ${get('year')}, ${get('hour')}:${get('minute')} ${get('dayPeriod').toLowerCase()}`;
  }

  private formatQuantity(value: number): string {
    return Number.isInteger(value) ? String(value) : value.toFixed(3).replace(/\.?0+$/, '');
  }

  async assignPublicInvoiceCode(order: SalesOrder): Promise<{ code: string; url: string }> {
    const branch = order.billing_branch ?? order.warehouse?.billing_branch ?? null;
    const code = await this.ensurePublicInvoiceCode(order, branch);
    return {
      code,
      url: this.buildPortalUrl(code, order.customer?.email),
    };
  }

  private async ensurePublicInvoiceCode(
    order: SalesOrder,
    billingBranch: BillingBranch | null,
  ): Promise<string> {
    if (order.public_invoice_code) {
      return order.public_invoice_code;
    }

    const fiscal = order.fiscal_configuration;
    let code = buildPublicInvoiceCode(
      fiscal?.prefix,
      billingBranch?.prefix,
      order.folio,
      order.fiscal_razon_social || fiscal?.razon_social,
      billingBranch?.code || billingBranch?.city,
    );

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        await this.salesOrderRepo.update({ id: order.id }, { public_invoice_code: code });
        order.public_invoice_code = code;
        return code;
      } catch (error) {
        if (!this.isUniqueViolation(error)) {
          throw error;
        }
        code = withCollisionSuffix(code, order.id);
      }
    }

    throw new Error(`No se pudo asignar folio público al recibo ${order.folio}`);
  }

  private buildPortalUrl(publicInvoiceCode: string, email?: string | null): string {
    const base = this.configService.get<string>('SELF_INVOICE_PORTAL_BASE_URL');
    const usableEmail =
      email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? email.trim() : null;
    return buildSelfInvoicePortalUrl(publicInvoiceCode, usableEmail, base);
  }

  private isUniqueViolation(error: unknown): boolean {
    if (error instanceof QueryFailedError) {
      const driver = error.driverError as { errno?: number; code?: string } | undefined;
      return driver?.errno === 1062 || driver?.code === 'ER_DUP_ENTRY';
    }
    return false;
  }

  /**
   * Texto del ticket ESC/POS guardado. Salta los comandos con sus datos: el QR (GS ( k) traía el link
   * y basura como «k1A2k1C…» en el PDF, y la imagen raster (GS v 0) metía letras sueltas.
   * Quita el link escrito de tickets viejos (ahora solo va el QR).
   */
  private extractPlainTextFromEscPos(buffer: Buffer): string {
    return this.stripStyleMarkers(this.extractStyledTextFromEscPos(buffer));
  }

  /**
   * Texto del ticket con marcas de estilo por línea (!H! grande centrado, !S! chica centrada,
   * !CB! centrada negrita, !C! centrada, !R! derecha) siguiendo ESC a / ESC E / ESC M / ESC ! / GS !.
   * Sirve para que el PDF respete lo centrado igual que la impresora.
   */
  private extractStyledTextFromEscPos(buffer: Buffer): string {
    const bytes = buffer;
    const pc850: Record<number, string> = { 0xad: '¡', 0xa8: '¿', 0xa4: 'ñ', 0xa5: 'Ñ' };
    const out: string[] = [];
    let line = '';
    let align = 0;
    let bold = false;
    let fontB = false;
    let big = false;
    let lineAlign = 0;
    let lineBold = false;
    let lineFontB = false;
    let lineBig = false;
    const flush = () => {
      if (!line.trim()) {
        out.push('');
      } else {
        const center = lineAlign === 1;
        const marker = center
          ? lineBig
            ? '!H!'
            : lineFontB
              ? '!S!'
              : lineBold
                ? '!CB!'
                : '!C!'
          : lineAlign === 2
            ? '!R!'
            : '';
        out.push(marker + line);
      }
      line = '';
    };
    let i = 0;
    while (i < bytes.length) {
      const b = bytes[i];
      if (b === 0x1d && bytes[i + 1] === 0x28 && bytes[i + 2] === 0x6b) {
        // GS ( k pL pH datos
        const len = (bytes[i + 3] ?? 0) + (bytes[i + 4] ?? 0) * 256;
        i += 5 + len;
        continue;
      }
      if (b === 0x1d && bytes[i + 1] === 0x76 && bytes[i + 2] === 0x30) {
        // GS v 0 m xL xH yL yH imagen
        const w = (bytes[i + 4] ?? 0) + (bytes[i + 5] ?? 0) * 256;
        const h = (bytes[i + 6] ?? 0) + (bytes[i + 7] ?? 0) * 256;
        i += 8 + w * h;
        continue;
      }
      if (b === 0x1b) {
        // ESC @ sin parámetro; el resto de los que usamos lleva uno.
        const cmd = bytes[i + 1];
        const n = bytes[i + 2] ?? 0;
        if (cmd === 0x40) {
          align = 0;
          bold = false;
          fontB = false;
          big = false;
          i += 2;
          continue;
        }
        if (cmd === 0x61) align = n % 48;
        else if (cmd === 0x45) bold = (n & 1) === 1;
        else if (cmd === 0x4d) fontB = (n & 1) === 1;
        else if (cmd === 0x21) {
          bold = (n & 0x08) !== 0;
          big = (n & 0x30) !== 0;
          fontB = (n & 0x01) !== 0;
        }
        i += 3;
        continue;
      }
      if (b === 0x1d) {
        // GS V m (n): corte; GS ! n, GS B n, etc.
        const cmd = bytes[i + 1];
        // Solo doble ancho cuenta como «grande»; la letra alta (0x01) mantiene las columnas.
        if (cmd === 0x21) big = ((bytes[i + 2] ?? 0) & 0xf0) !== 0;
        i += cmd === 0x56 && (bytes[i + 2] === 0x41 || bytes[i + 2] === 0x42) ? 4 : 3;
        continue;
      }
      if (b === 0x0a) {
        flush();
        i += 1;
        continue;
      }
      if ((b >= 0x20 && b <= 0x7e) || pc850[b]) {
        if (!line) {
          lineAlign = align;
          lineBold = bold;
          lineFontB = fontB;
          lineBig = big;
        }
        line += pc850[b] ?? String.fromCharCode(b);
      }
      i += 1;
    }
    if (line) flush();
    return stripInvoiceUrlLines(out.join('\n')).trim();
  }
}

function transferTicketLines(collection: PosSaleCollection, transferMxn: number): string[] {
  const payments = transferPaymentsForResponse(
    collection.transfer_payments,
    transferMxn,
    collection.transfer_reference,
  );
  if (payments.length > 1) {
    return payments.flatMap((payment, index) => [
      compactMoneyLine(`Transferencia ${index + 1}:`, formatMoney(payment.amount_mxn)),
      ...leftLabelLines(`Ref. ${index + 1}:`, payment.reference),
    ]);
  }
  return [compactMoneyLine('Transferencia:', formatMoney(transferMxn))];
}

function payerTicketLines(collection: PosSaleCollection): string[] {
  const lines: string[] = [];
  const transferMxn = Number(collection.amount_transfer_mxn) || 0;
  const cardMxn = Number(collection.amount_card_mxn) || 0;
  const checkMxn = Number(collection.amount_check_mxn) || 0;
  const checkUsd = Number(collection.amount_check_usd) || 0;
  if (transferMxn > 0 && collection.transfer_payer_name) {
    lines.push(...leftLabelLines('Nombre transf.:', collection.transfer_payer_name));
  }
  if (transferMxn > 0 && collection.transfer_payer_business_name) {
    lines.push(...leftLabelLines('Razon social:', collection.transfer_payer_business_name));
  }
  if (cardMxn > 0 && collection.card_payer_name) {
    lines.push(...leftLabelLines('Nombre tarjeta:', collection.card_payer_name));
  }
  if (cardMxn > 0 && collection.card_payer_phone) {
    lines.push(...leftLabelLines('Tel. tarjeta:', collection.card_payer_phone));
  }
  if ((checkMxn > 0 || checkUsd > 0) && collection.check_payer_name) {
    lines.push(...leftLabelLines('Nombre cheque:', collection.check_payer_name));
  }
  if ((checkMxn > 0 || checkUsd > 0) && collection.check_payer_phone) {
    lines.push(...leftLabelLines('Tel. cheque:', collection.check_payer_phone));
  }
  return lines;
}
