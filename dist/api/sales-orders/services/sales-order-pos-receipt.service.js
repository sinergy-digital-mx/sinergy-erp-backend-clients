"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var SalesOrderPosReceiptService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalesOrderPosReceiptService = exports.SALES_ORDER_TICKET_RECIBO_NAMES = void 0;
const common_1 = require("@nestjs/common");
const pdfmake_1 = __importDefault(require("pdfmake"));
const QRCode = __importStar(require("qrcode"));
const path = __importStar(require("path"));
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const s3_service_1 = require("../../../common/services/s3.service");
const document_language_enum_1 = require("../../../common/enums/document-language.enum");
const public_invoice_code_util_1 = require("../../../common/utils/public-invoice-code.util");
const sales_order_entity_1 = require("../../../entities/sales-orders/sales-order.entity");
const pos_sale_collection_entity_1 = require("../../../entities/pos/pos-sale-collection.entity");
const pos_sale_payment_method_enum_1 = require("../../../entities/pos/pos-sale-payment-method.enum");
const billing_branch_entity_1 = require("../../../entities/billing/billing-branch.entity");
const sales_order_documents_service_1 = require("./sales-order-documents.service");
const sales_order_document_type_entity_1 = require("../../../entities/sales-orders/sales-order-document-type.entity");
const escpos_util_1 = require("../utils/escpos.util");
const pos_card_payments_util_1 = require("../../pos-shifts/utils/pos-card-payments.util");
const pos_transfer_payments_util_1 = require("../../pos-shifts/utils/pos-transfer-payments.util");
const pos_cash_payment_util_1 = require("../../pos-shifts/utils/pos-cash-payment.util");
const invoice_month_deadline_util_1 = require("../utils/invoice-month-deadline.util");
const pos_ticket_options_util_1 = require("../utils/pos-ticket-options.util");
exports.SALES_ORDER_TICKET_RECIBO_NAMES = ['TICKET / RECIBO', 'TICKET_RECIBO'];
const THERMAL_PDF_CONTENT_WIDTH = 206.77;
let SalesOrderPosReceiptService = SalesOrderPosReceiptService_1 = class SalesOrderPosReceiptService {
    salesOrderRepo;
    collectionRepo;
    billingBranchRepo;
    documentTypeRepo;
    documentsService;
    s3Service;
    configService;
    logger = new common_1.Logger(SalesOrderPosReceiptService_1.name);
    ticketDocumentTypeIdCache = null;
    constructor(salesOrderRepo, collectionRepo, billingBranchRepo, documentTypeRepo, documentsService, s3Service, configService) {
        this.salesOrderRepo = salesOrderRepo;
        this.collectionRepo = collectionRepo;
        this.billingBranchRepo = billingBranchRepo;
        this.documentTypeRepo = documentTypeRepo;
        this.documentsService = documentsService;
        this.s3Service = s3Service;
        this.configService = configService;
    }
    async generateAndSavePosTicket(tenantId, salesOrderId, uploadedBy) {
        const { order, collection } = await this.loadReceiptContext(tenantId, salesOrderId);
        const billingBranchId = order.billing_branch_id ?? order.warehouse?.billing_branch_id ?? null;
        const billingBranch = billingBranchId
            ? await this.billingBranchRepo.findOne({
                where: { id: billingBranchId },
            })
            : null;
        const publicInvoiceCode = await this.ensurePublicInvoiceCode(order, billingBranch);
        const selfInvoiceUrl = this.buildPortalUrl(publicInvoiceCode, order.customer?.email);
        const ticketOptions = await this.loadTicketOptions(tenantId, order.fiscal_configuration_id ?? order.fiscal_configuration?.id ?? null, billingBranchId);
        const advance = await this.loadAppliedAdvance(tenantId, order);
        const plainText = this.buildPlainTextReceipt(order, collection, billingBranch, publicInvoiceCode, selfInvoiceUrl, ticketOptions, advance);
        const escposBuffer = this.buildEscPosReceipt(plainText, ticketOptions);
        const fileName = `TICKET_RECIBO-${order.folio}.escpos`;
        const s3Key = await this.s3Service.uploadEntityFile(tenantId, 'sales_orders', order.id, 'TICKET_RECIBO', escposBuffer, fileName, 'application/octet-stream');
        await this.deleteExistingTickets(salesOrderId);
        const ticketDocumentTypeId = await this.resolveTicketDocumentTypeId();
        const document = await this.documentsService.uploadDocument(salesOrderId, ticketDocumentTypeId, fileName, s3Key, escposBuffer.length, 'application/octet-stream', uploadedBy, document_language_enum_1.DocumentLanguage.ES);
        let downloadUrl = null;
        try {
            downloadUrl = await this.s3Service.getSignedUrl(s3Key, 3600);
        }
        catch (error) {
            this.logger.warn(`No se pudo firmar URL del ticket ${salesOrderId}: ${error}`);
        }
        return this.buildReceiptResult(escposBuffer, plainText, document.id, fileName, downloadUrl, publicInvoiceCode, selfInvoiceUrl);
    }
    async getPosTicketPdf(tenantId, salesOrderId, uploadedBy) {
        const order = await this.salesOrderRepo.findOne({
            where: { id: salesOrderId, tenant_id: tenantId },
        });
        if (!order) {
            throw new common_1.NotFoundException('Orden de venta no encontrada');
        }
        let generated = false;
        let receipt;
        try {
            receipt = await this.getPosTicket(tenantId, salesOrderId);
        }
        catch (error) {
            if (!(error instanceof common_1.NotFoundException)) {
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
        let styledText = '';
        try {
            styledText = receipt.escpos_base64
                ? this.extractStyledTextFromEscPos(Buffer.from(receipt.escpos_base64, 'base64'))
                : '';
        }
        catch {
            styledText = '';
        }
        const buffer = await this.renderThermalPdf(styledText || text, receipt.self_invoice_url);
        const safeFolio = String(order.folio || salesOrderId).replace(/[^\w.-]+/g, '_');
        return { buffer, fileName: `TICKET-${safeFolio}.pdf`, generated };
    }
    async getPosTicketRawBuffer(tenantId, salesOrderId) {
        const order = await this.salesOrderRepo.findOne({
            where: { id: salesOrderId, tenant_id: tenantId },
        });
        if (!order) {
            throw new common_1.NotFoundException('Orden de venta no encontrada');
        }
        const ticketDoc = await this.findExistingTicket(salesOrderId);
        if (!ticketDoc) {
            throw new common_1.NotFoundException('Ticket de recibo no generado para esta orden');
        }
        const buffer = await this.s3Service.getFileBuffer(ticketDoc.file_path);
        return { buffer, fileName: ticketDoc.document_name };
    }
    async getPosTicket(tenantId, salesOrderId) {
        const order = await this.salesOrderRepo.findOne({
            where: { id: salesOrderId, tenant_id: tenantId },
            relations: ['customer'],
        });
        if (!order) {
            throw new common_1.NotFoundException('Orden de venta no encontrada');
        }
        const ticketDoc = await this.findExistingTicket(salesOrderId);
        if (!ticketDoc) {
            throw new common_1.NotFoundException('Ticket de recibo no generado para esta orden');
        }
        return this.buildReceiptResultFromDocument(order, ticketDoc);
    }
    async reprintPosTicket(tenantId, salesOrderId) {
        return this.getPosTicket(tenantId, salesOrderId);
    }
    async regeneratePosTicket(tenantId, salesOrderId, uploadedBy) {
        this.logger.warn(`[TEMP] Regenerando ticket POS ${salesOrderId} por usuario ${uploadedBy}`);
        return this.generateAndSavePosTicket(tenantId, salesOrderId, uploadedBy);
    }
    async refreshTicketIfExists(tenantId, salesOrderId, uploadedBy) {
        const ticketDoc = await this.findExistingTicket(salesOrderId);
        if (!ticketDoc) {
            return;
        }
        await this.generateAndSavePosTicket(tenantId, salesOrderId, uploadedBy);
    }
    buildReceiptResult(escposBuffer, plainText, documentId, fileName, downloadUrl, publicInvoiceCode = null, selfInvoiceUrl = null) {
        const escposHex = (0, escpos_util_1.bufferToEscPosHex)(escposBuffer);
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
    async buildReceiptResultFromDocument(order, ticketDoc) {
        const publicInvoiceCode = order.public_invoice_code ?? null;
        const selfInvoiceUrl = publicInvoiceCode
            ? this.buildPortalUrl(publicInvoiceCode, order.customer?.email)
            : null;
        let plainText = '';
        try {
            const buffer = await this.s3Service.getFileBuffer(ticketDoc.file_path);
            plainText = this.extractPlainTextFromEscPos(buffer);
            return this.buildReceiptResult(buffer, plainText, ticketDoc.id, ticketDoc.document_name, ticketDoc.path ?? null, publicInvoiceCode, selfInvoiceUrl);
        }
        catch (error) {
            this.logger.warn(`Error leyendo ticket ${order.id}: ${error}`);
        }
        return this.buildReceiptResult(Buffer.alloc(0), plainText, ticketDoc.id, ticketDoc.document_name, ticketDoc.path ?? null, publicInvoiceCode, selfInvoiceUrl);
    }
    async renderThermalPdf(plainText, selfInvoiceUrl) {
        const qrUrl = selfInvoiceUrl?.trim() ||
            this.findInvoiceUrl(plainText.split(/\r?\n/).map((line) => line.replace(/^![A-Z]+!/, '')));
        const lines = (0, escpos_util_1.stripInvoiceUrlLines)(plainText).split(/\r?\n/);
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
        const printer = new pdfmake_1.default({
            Roboto: {
                normal: path.join(process.cwd(), 'src/_public/fonts/Roboto-Regular.ttf'),
                bold: path.join(process.cwd(), 'src/_public/fonts/Roboto-Bold.ttf'),
                italics: path.join(process.cwd(), 'src/_public/fonts/Roboto-Italic.ttf'),
                bolditalics: path.join(process.cwd(), 'src/_public/fonts/Roboto-BoldItalic.ttf'),
            },
        });
        return new Promise((resolve, reject) => {
            try {
                const pdfDoc = printer.createPdfKitDocument({
                    pageSize: { width, height },
                    pageMargins: [10, 12, 10, 12],
                    defaultStyle: { font: 'Roboto', fontSize: 7.5 },
                    content,
                });
                const chunks = [];
                pdfDoc.on('data', (chunk) => chunks.push(chunk));
                pdfDoc.on('end', () => resolve(Buffer.concat(chunks)));
                pdfDoc.on('error', reject);
                pdfDoc.end();
            }
            catch (error) {
                reject(error);
            }
        });
    }
    buildThermalPdfContent(lines, qrUrl, qrImage) {
        const content = [];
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
            const segments = line.trim().length ? line.trim().split(/\s{2,}/) : [];
            if (/^\s*([-=_*])\1{7,}\s*$/.test(line)) {
                content.push({
                    canvas: [{ type: 'line', x1: 0, y1: 4, x2: THERMAL_PDF_CONTENT_WIDTH, y2: 4, lineWidth: 0.6, dash: { length: 2, space: 1.5 } }],
                    margin: [0, 0, 0, 2],
                });
                continue;
            }
            if (segments.length >= 2 && !/^\s{6,}/.test(line)) {
                content.push({
                    columns: segments.map((segment, index) => index === 0
                        ? { text: segment, width: '*' }
                        : { text: segment, width: 'auto', alignment: 'right', margin: [6, 0, 0, 0] }),
                    fontSize: 7.5,
                });
            }
            else {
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
    findInvoiceUrl(lines) {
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
    isInvoiceUrlStart(line, qrUrl) {
        const text = line.trim();
        return text.startsWith('http') && (qrUrl.startsWith(text) || text.startsWith(qrUrl));
    }
    async findExistingTicket(salesOrderId) {
        const documents = await this.documentsService.getDocuments(salesOrderId);
        const ticketTypeId = await this.resolveTicketDocumentTypeId();
        const byType = documents.find((doc) => Number(doc.document_type_id) === ticketTypeId);
        if (byType)
            return byType;
        const byName = documents.find((doc) => exports.SALES_ORDER_TICKET_RECIBO_NAMES.includes(doc.document_type_name));
        if (byName)
            return byName;
        return (documents.find((doc) => {
            const type = String(doc.document_type_name || '').toUpperCase();
            const file = String(doc.document_name || doc.file_name || '').toUpperCase();
            return type.includes('TICKET') || file.startsWith('TICKET_RECIBO');
        }) ?? null);
    }
    async resolveTicketDocumentTypeId() {
        if (this.ticketDocumentTypeIdCache != null) {
            return this.ticketDocumentTypeIdCache;
        }
        for (const name of exports.SALES_ORDER_TICKET_RECIBO_NAMES) {
            const found = await this.documentTypeRepo.findOne({ where: { name } });
            if (found) {
                this.ticketDocumentTypeIdCache = found.id;
                return found.id;
            }
        }
        const created = await this.documentTypeRepo.save(this.documentTypeRepo.create({
            name: 'TICKET / RECIBO',
            description: 'Ticket térmico ESC/POS de cobro POS',
        }));
        this.ticketDocumentTypeIdCache = created.id;
        this.logger.log(`Tipo de documento TICKET / RECIBO creado con id ${created.id}`);
        return created.id;
    }
    async loadReceiptContext(tenantId, salesOrderId) {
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
            throw new common_1.NotFoundException('Orden de venta no encontrada');
        }
        const collection = await this.collectionRepo.findOne({
            where: { sales_order_id: salesOrderId },
            relations: ['collected_by_user'],
        });
        if (!collection) {
            throw new common_1.NotFoundException('Cobro no encontrado para generar ticket');
        }
        return { order, collection };
    }
    async deleteExistingTickets(salesOrderId) {
        const documents = await this.documentsService.getDocuments(salesOrderId);
        const ticketTypeId = await this.resolveTicketDocumentTypeId();
        for (const doc of documents) {
            const isTicket = Number(doc.document_type_id) === ticketTypeId ||
                exports.SALES_ORDER_TICKET_RECIBO_NAMES.includes(doc.document_type_name);
            if (isTicket) {
                await this.documentsService.deleteDocument(doc.id);
            }
        }
    }
    async loadTicketOptions(tenantId, fiscalConfigurationId, billingBranchId) {
        try {
            const rows = await this.salesOrderRepo.query(`SELECT fiscal_configuration_id, billing_branch_id, options
           FROM pos_ticket_settings WHERE tenant_id = ?`, [tenantId]);
            return (0, pos_ticket_options_util_1.resolveTicketOptions)(rows, fiscalConfigurationId, billingBranchId);
        }
        catch (error) {
            this.logger.warn(`Configuración de ticket no disponible; se imprime completo: ${error}`);
            return { ...pos_ticket_options_util_1.FULL_TICKET_OPTIONS };
        }
    }
    async loadAppliedAdvance(tenantId, order) {
        if (!order.advance_invoice_id)
            return null;
        const rows = await this.salesOrderRepo.manager.query(`SELECT folio, total FROM electronic_invoices
        WHERE id = ? AND tenant_id = ? AND stamp_status IN ('stamped', 'cancel_pending', 'cancel_error')
        LIMIT 1`, [order.advance_invoice_id, tenantId]);
        const row = rows[0];
        const total = Number(row?.total ?? 0);
        return row && total > 0 ? { folio: row.folio || '', total } : null;
    }
    buildPlainTextReceipt(order, collection, billingBranch, publicInvoiceCode, selfInvoiceUrl, opts = pos_ticket_options_util_1.FULL_TICKET_OPTIONS, advance = null) {
        const lines = [];
        const fiscal = order.fiscal_configuration;
        const businessName = opts.header_text.trim() || order.fiscal_razon_social || fiscal?.razon_social || 'EMPRESA';
        const rfc = fiscal?.rfc ?? '';
        const address = this.formatBranchAddress(billingBranch, order);
        const soldAt = collection.created_at ?? order.updated_at ?? new Date();
        for (const headerLine of (0, escpos_util_1.wrapLines)(businessName.toUpperCase(), Math.floor(escpos_util_1.ESCPOS_CHARS_PER_LINE / 2))) {
            lines.push(`!H!${headerLine}`);
        }
        if (rfc && opts.show_rfc)
            lines.push(`!H!${rfc}`);
        if (opts.show_date)
            lines.push(`!C!${this.formatDateTime(soldAt)}`);
        if (address && opts.show_address) {
            for (const addressLine of (0, escpos_util_1.wrapLines)(address.toUpperCase(), escpos_util_1.ESCPOS_CHARS_PER_LINE)) {
                lines.push(`!S!${addressLine}`);
            }
        }
        const branchPhone = this.formatBranchPhone(billingBranch);
        if (branchPhone && opts.show_phone) {
            lines.push(`!S!TEL: ${branchPhone.toUpperCase()}`);
        }
        const usdRate = Number(order.exchange_rate) || 0;
        const inUsd = order.currency === 'USD' && usdRate > 0;
        const toDoc = (mxn) => (inUsd ? Math.round((mxn / usdRate) * 100) / 100 : mxn);
        const money = (mxn) => (inUsd ? (0, escpos_util_1.formatUsd)(toDoc(mxn)) : (0, escpos_util_1.formatMoney)(mxn));
        const lineMoney = (mxn) => (0, escpos_util_1.formatMoney)(toDoc(mxn));
        const unitMoney = (mxn) => (0, escpos_util_1.formatUnitMoney)(inUsd ? mxn / usdRate : mxn);
        lines.push('');
        if (inUsd) {
            lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)('Moneda:', `USD  T.C. ${usdRate.toFixed(4)}`)}`);
        }
        if (opts.show_column_headers) {
            lines.push(opts.show_quantity_price
                ? `!N!${(0, escpos_util_1.productLine)('DESCRIPCION', 'CANT.', 'PRECIO', 'TOTAL', escpos_util_1.ESCPOS_CHARS_PER_LINE)}`
                : `!N!${(0, escpos_util_1.compactMoneyLine)('DESCRIPCION', 'TOTAL')}`);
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
                lines.push(`!N!${(0, escpos_util_1.productLine)(description, this.formatQuantity(qty), unitMoney(unitPrice), lineMoney(lineTotal), escpos_util_1.ESCPOS_CHARS_PER_LINE)}`);
            }
            else {
                const label = qty === 1 ? description : `${this.formatQuantity(qty)} ${description}`;
                lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)(label, money(lineTotal))}`);
            }
            if (lineDiscount > 0) {
                const pct = Number(item.discount_percentage) || 0;
                let discountLabel;
                if (item.product_discount?.name) {
                    productDiscountAmount += lineDiscount;
                    discountLabel = `DESC PROD: ${item.product_discount.name.toUpperCase()}`;
                }
                else if (pct > 0) {
                    priceDiscountAmount += lineDiscount;
                    const shown = Math.round(pct * 100) / 100;
                    const pctLabel = Number.isInteger(shown)
                        ? String(shown)
                        : shown.toFixed(2).replace(/\.?0+$/, '');
                    discountLabel = `DESC. PRECIO ${pctLabel}%`;
                }
                else {
                    productDiscountAmount += lineDiscount;
                    discountLabel = 'DESCUENTO';
                }
                if (opts.show_totals_breakdown || opts.show_quantity_price) {
                    lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)(`  ${discountLabel}`, `-${money(lineDiscount)}`)}`);
                }
            }
        }
        const globalDiscountAmount = Number(order.global_discount_amount) || 0;
        const orderTotal = advance
            ? Number(order.total) || 0
            : Number(collection.order_total_mxn) || Number(order.total) || 0;
        const lineCount = order.line_items?.length ?? 0;
        lines.push('');
        if (!opts.show_totals_breakdown) {
            if (globalDiscountAmount > 0) {
                lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)('Descuento:', `-${money(globalDiscountAmount)}`)}`);
            }
            const ivaTotal = Number(order.iva_total) || 0;
            if (ivaTotal > 0.004) {
                lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)('IVA:', money(ivaTotal))}`);
            }
            lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)('Total:', inUsd ? (0, escpos_util_1.formatUsd)(toDoc(orderTotal)) : (0, escpos_util_1.formatMoney)(orderTotal))}`);
        }
        if (opts.show_totals_breakdown) {
            lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)('Subtotal:', money(subtotalBeforeDiscount))}`);
            lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)('Descuento:', `-${money(totalLineDiscountAmount + globalDiscountAmount)}`)}`);
            if (productDiscountAmount > 0) {
                lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)('  Desc. por producto:', `-${money(productDiscountAmount)}`)}`);
            }
            if (priceDiscountAmount > 0) {
                lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)('  Desc. en precio:', `-${money(priceDiscountAmount)}`)}`);
            }
            if (globalDiscountAmount > 0) {
                const globalLabel = order.global_discount?.name
                    ? `Desc. global (${order.global_discount.name})`
                    : 'Desc. global';
                lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)(`  ${globalLabel}:`, `-${money(globalDiscountAmount)}`)}`);
            }
            if (inUsd) {
                const totalUsd = toDoc(orderTotal);
                const netUsd = toDoc(subtotalBeforeDiscount) - toDoc(totalLineDiscountAmount + globalDiscountAmount);
                lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)('IVA:', (0, escpos_util_1.formatUsd)(Math.round((totalUsd - netUsd) * 100) / 100))}`);
                lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)('Total:', (0, escpos_util_1.formatUsd)(totalUsd))}`);
                lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)('Equivale a:', `${(0, escpos_util_1.formatMoney)(orderTotal)} MXN`)}`);
            }
            else {
                lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)('IVA:', (0, escpos_util_1.formatMoney)(Number(order.iva_total) || 0))}`);
                lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)('Total:', (0, escpos_util_1.formatMoney)(orderTotal))}`);
            }
        }
        if (advance) {
            const label = advance.folio ? `Anticipo ${advance.folio}:` : 'Anticipo:';
            lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)(label, `-${money(advance.total)}`)}`);
            lines.push(`!N!${(0, escpos_util_1.compactMoneyLine)('A pagar:', money(Math.max(0, Number((orderTotal - advance.total).toFixed(2)))))}`);
        }
        if (opts.show_payments) {
            lines.push(`!N!${'-'.repeat(escpos_util_1.ESCPOS_CHARS_PER_LINE)}`);
            lines.push(...this.buildPaymentLines(collection, inUsd ? usdRate : null).map((line) => `!N!${line}`));
        }
        if (opts.show_payments || opts.show_counts) {
            lines.push(`!N!${'-'.repeat(escpos_util_1.ESCPOS_CHARS_PER_LINE)}`);
        }
        if (opts.show_counts) {
            lines.push(`!N!${(0, escpos_util_1.twoColumnLine)(`Renglones: ${lineCount}`, `Cantidad: ${this.formatQuantity(totalQty)}`)}`);
        }
        if (opts.show_sale_info || opts.show_customer)
            lines.push('');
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
        const observationLines = opts.show_notes ? (0, escpos_util_1.observationTicketLines)(order.notes) : [];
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
                for (const part of (0, escpos_util_1.wrapLines)(footerLine.toUpperCase(), escpos_util_1.ESCPOS_CHARS_PER_LINE)) {
                    lines.push(`!CB!${part}`);
                }
            }
        }
        if (opts.show_invoice_qr) {
            lines.push('');
            lines.push('!CB!FACTURA TU COMPRA');
            lines.push(`!CB!${(0, invoice_month_deadline_util_1.invoiceMonthDeadlineLine)(soldAt)}`);
            lines.push('!C!Escanea el QR para facturar');
            lines.push(`!QR!${selfInvoiceUrl}`);
            lines.push(`!C!Folio: ${publicInvoiceCode}`);
        }
        return lines.join('\n');
    }
    pushFooterLines(lines, label, value) {
        for (const part of (0, escpos_util_1.leftLabelLines)(label, value)) {
            lines.push(`!N!${part}`);
        }
    }
    async buildCorteTicketBase64(tenantId, fiscalConfigurationId, billingBranchId, bodyLines, fallbackName) {
        const opts = await this.loadTicketOptions(tenantId, fiscalConfigurationId, billingBranchId);
        const businessName = opts.header_text.trim() || fallbackName || 'EMPRESA';
        const lines = [
            ...(0, escpos_util_1.wrapLines)(businessName.toUpperCase(), Math.floor(escpos_util_1.ESCPOS_CHARS_PER_LINE / 2)).map((line) => `!H!${line}`),
            ...bodyLines,
        ];
        return this.buildEscPosReceipt(lines.join('\n'), opts).toString('base64');
    }
    buildEscPosReceipt(plainText, opts = pos_ticket_options_util_1.FULL_TICKET_OPTIONS) {
        const builder = new escpos_util_1.EscPosBuilder().initialize();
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
                    if (opts.text_tall)
                        builder.raw([0x1d, 0x21, 0x01]);
                    builder.textLine(text);
                    if (opts.text_tall)
                        builder.characterSizeNormal();
                    if (opts.text_bold)
                        builder.bold(false);
            }
        }
        return builder.cut(true).build();
    }
    parseStyleLine(line) {
        const match = line.match(/^!([A-Z]+)!(.*)$/);
        if (match) {
            return { style: match[1], text: match[2] };
        }
        return { style: 'N', text: line };
    }
    stripStyleMarkers(text) {
        return text.replace(/^![A-Z]+!/gm, '');
    }
    buildPaymentLines(collection, documentUsdRate = null) {
        const lines = [];
        const cashMxn = Number(collection.amount_cash_mxn) || 0;
        const cashUsd = Number(collection.amount_cash_usd) || 0;
        const transferMxn = Number(collection.amount_transfer_mxn) || 0;
        const cardMxn = Number(collection.amount_card_mxn) || 0;
        const checkMxn = Number(collection.amount_check_mxn) || 0;
        const checkUsd = Number(collection.amount_check_usd) || 0;
        const changeMxn = Number(collection.change_cash_mxn) || 0;
        const changeUsd = Number(collection.change_cash_usd) || 0;
        const changeShown = (0, pos_cash_payment_util_1.displayCashChange)(changeMxn, changeUsd, Number(collection.usd_exchange_rate) || 0);
        const receivedMxn = Number(collection.received_cash_mxn) || (cashMxn > 0 ? cashMxn + changeMxn : 0);
        const receivedUsd = Number(collection.received_cash_usd) || (cashUsd > 0 ? cashUsd + changeUsd : 0);
        lines.push((0, escpos_util_1.compactMoneyLine)('Recibido Pesos:', (0, escpos_util_1.formatMoney)(receivedMxn)));
        lines.push((0, escpos_util_1.compactMoneyLine)('Recibido Dolares:', (0, escpos_util_1.formatUsd)(receivedUsd)));
        if (collection.payment_method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.CARD && cardMxn > 0) {
            const cards = (0, pos_card_payments_util_1.cardPaymentsForResponse)(collection.card_payments, cardMxn, collection.card_reference, collection.card_kind);
            const label = (0, pos_card_payments_util_1.cardTicketLabel)(cards[0]?.card_kind ?? collection.card_kind, 0, false);
            lines.push((0, escpos_util_1.compactMoneyLine)(`${label}:`, (0, escpos_util_1.formatMoney)(cardMxn)));
        }
        else if (collection.payment_method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.TRANSFER && transferMxn > 0) {
            lines.push(...transferTicketLines(collection, transferMxn));
        }
        else if (collection.payment_method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.CHECK && (checkMxn > 0 || checkUsd > 0)) {
            if (checkMxn > 0)
                lines.push((0, escpos_util_1.compactMoneyLine)('Cheque:', (0, escpos_util_1.formatMoney)(checkMxn)));
            if (checkUsd > 0)
                lines.push((0, escpos_util_1.compactMoneyLine)('Cheque USD:', (0, escpos_util_1.formatUsd)(checkUsd)));
        }
        else if (collection.payment_method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.CREDIT) {
            const creditMxn = Number(collection.amount_credit_mxn) || 0;
            if (creditMxn > 0) {
                lines.push((0, escpos_util_1.compactMoneyLine)('Credito:', documentUsdRate
                    ? (0, escpos_util_1.formatUsd)(Math.round((creditMxn / documentUsdRate) * 100) / 100)
                    : (0, escpos_util_1.formatMoney)(creditMxn)));
            }
        }
        else if (collection.payment_method === pos_sale_payment_method_enum_1.PosSalePaymentMethod.MIXED) {
            if (transferMxn > 0)
                lines.push(...transferTicketLines(collection, transferMxn));
            const cardPayments = (0, pos_card_payments_util_1.cardPaymentsForResponse)(collection.card_payments, cardMxn, collection.card_reference, collection.card_kind);
            if (cardPayments.length > 1) {
                cardPayments.forEach((payment, index) => {
                    const label = (0, pos_card_payments_util_1.cardTicketLabel)(payment.card_kind, index, true);
                    lines.push((0, escpos_util_1.compactMoneyLine)(`${label}:`, (0, escpos_util_1.formatMoney)(payment.amount_mxn)));
                });
            }
            else if (cardMxn > 0) {
                const label = (0, pos_card_payments_util_1.cardTicketLabel)(cardPayments[0]?.card_kind ?? collection.card_kind, 0, false);
                lines.push((0, escpos_util_1.compactMoneyLine)(`${label}:`, (0, escpos_util_1.formatMoney)(cardMxn)));
            }
            if (checkMxn > 0) {
                lines.push((0, escpos_util_1.compactMoneyLine)('Cheque:', (0, escpos_util_1.formatMoney)(checkMxn)));
            }
            if (checkUsd > 0) {
                lines.push((0, escpos_util_1.compactMoneyLine)('Cheque USD:', (0, escpos_util_1.formatUsd)(checkUsd)));
            }
        }
        lines.push(...payerTicketLines(collection));
        lines.push((0, escpos_util_1.compactMoneyLine)('Cambio Pesos:', (0, escpos_util_1.formatMoney)(changeShown.mxn)));
        lines.push((0, escpos_util_1.compactMoneyLine)('Cambio Dolares:', (0, escpos_util_1.formatUsd)(changeShown.usd)));
        return lines;
    }
    formatBranchAddress(billingBranch, order) {
        if (billingBranch) {
            return [billingBranch.address, billingBranch.city, billingBranch.state]
                .filter(Boolean)
                .join(', ');
        }
        const warehouse = order.warehouse;
        if (!warehouse)
            return '';
        return [warehouse.street, warehouse.city, warehouse.state].filter(Boolean).join(', ');
    }
    formatBranchPhone(billingBranch) {
        const phone = billingBranch?.phone?.trim();
        return phone || '';
    }
    formatCustomerName(order) {
        const walkInName = order.walk_in_name?.trim();
        if (walkInName) {
            return walkInName.toUpperCase();
        }
        const customer = order.customer;
        if (!customer)
            return 'MOSTRADOR';
        if (customer.company_name)
            return customer.company_name.toUpperCase();
        const fullName = [customer.name, customer.lastname].filter(Boolean).join(' ').trim();
        if (fullName)
            return fullName.toUpperCase();
        if (customer.fiscal_razon_social)
            return customer.fiscal_razon_social.toUpperCase();
        return 'MOSTRADOR';
    }
    formatUserName(user) {
        if (!user)
            return 'N/A';
        return [user.first_name, user.last_name].filter(Boolean).join(' ').trim().toUpperCase() || 'N/A';
    }
    formatDateTime(date) {
        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone: 'America/Tijuana',
            day: 'numeric',
            month: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        }).formatToParts(new Date(date));
        const get = (type) => parts.find((p) => p.type === type)?.value ?? '';
        const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
        const month = months[Number(get('month')) - 1] ?? '';
        return `${get('day')} ${month} ${get('year')}, ${get('hour')}:${get('minute')} ${get('dayPeriod').toLowerCase()}`;
    }
    formatQuantity(value) {
        return Number.isInteger(value) ? String(value) : value.toFixed(3).replace(/\.?0+$/, '');
    }
    async assignPublicInvoiceCode(order) {
        const branch = order.billing_branch ?? order.warehouse?.billing_branch ?? null;
        const code = await this.ensurePublicInvoiceCode(order, branch);
        return {
            code,
            url: this.buildPortalUrl(code, order.customer?.email),
        };
    }
    async ensurePublicInvoiceCode(order, billingBranch) {
        if (order.public_invoice_code) {
            return order.public_invoice_code;
        }
        const fiscal = order.fiscal_configuration;
        let code = (0, public_invoice_code_util_1.buildPublicInvoiceCode)(fiscal?.prefix, billingBranch?.prefix, order.folio, order.fiscal_razon_social || fiscal?.razon_social, billingBranch?.code || billingBranch?.city);
        for (let attempt = 0; attempt < 3; attempt += 1) {
            try {
                await this.salesOrderRepo.update({ id: order.id }, { public_invoice_code: code });
                order.public_invoice_code = code;
                return code;
            }
            catch (error) {
                if (!this.isUniqueViolation(error)) {
                    throw error;
                }
                code = (0, public_invoice_code_util_1.withCollisionSuffix)(code, order.id);
            }
        }
        throw new Error(`No se pudo asignar folio público al recibo ${order.folio}`);
    }
    buildPortalUrl(publicInvoiceCode, email) {
        const base = this.configService.get('SELF_INVOICE_PORTAL_BASE_URL');
        const usableEmail = email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? email.trim() : null;
        return (0, public_invoice_code_util_1.buildSelfInvoicePortalUrl)(publicInvoiceCode, usableEmail, base);
    }
    isUniqueViolation(error) {
        if (error instanceof typeorm_2.QueryFailedError) {
            const driver = error.driverError;
            return driver?.errno === 1062 || driver?.code === 'ER_DUP_ENTRY';
        }
        return false;
    }
    extractPlainTextFromEscPos(buffer) {
        return this.stripStyleMarkers(this.extractStyledTextFromEscPos(buffer));
    }
    extractStyledTextFromEscPos(buffer) {
        const bytes = buffer;
        const pc850 = { 0xad: '¡', 0xa8: '¿', 0xa4: 'ñ', 0xa5: 'Ñ' };
        const out = [];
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
            }
            else {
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
                const len = (bytes[i + 3] ?? 0) + (bytes[i + 4] ?? 0) * 256;
                i += 5 + len;
                continue;
            }
            if (b === 0x1d && bytes[i + 1] === 0x76 && bytes[i + 2] === 0x30) {
                const w = (bytes[i + 4] ?? 0) + (bytes[i + 5] ?? 0) * 256;
                const h = (bytes[i + 6] ?? 0) + (bytes[i + 7] ?? 0) * 256;
                i += 8 + w * h;
                continue;
            }
            if (b === 0x1b) {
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
                if (cmd === 0x61)
                    align = n % 48;
                else if (cmd === 0x45)
                    bold = (n & 1) === 1;
                else if (cmd === 0x4d)
                    fontB = (n & 1) === 1;
                else if (cmd === 0x21) {
                    bold = (n & 0x08) !== 0;
                    big = (n & 0x30) !== 0;
                    fontB = (n & 0x01) !== 0;
                }
                i += 3;
                continue;
            }
            if (b === 0x1d) {
                const cmd = bytes[i + 1];
                if (cmd === 0x21)
                    big = ((bytes[i + 2] ?? 0) & 0xf0) !== 0;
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
        if (line)
            flush();
        return (0, escpos_util_1.stripInvoiceUrlLines)(out.join('\n')).trim();
    }
};
exports.SalesOrderPosReceiptService = SalesOrderPosReceiptService;
exports.SalesOrderPosReceiptService = SalesOrderPosReceiptService = SalesOrderPosReceiptService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(sales_order_entity_1.SalesOrder)),
    __param(1, (0, typeorm_1.InjectRepository)(pos_sale_collection_entity_1.PosSaleCollection)),
    __param(2, (0, typeorm_1.InjectRepository)(billing_branch_entity_1.BillingBranch)),
    __param(3, (0, typeorm_1.InjectRepository)(sales_order_document_type_entity_1.SalesOrderDocumentType)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        sales_order_documents_service_1.SalesOrderDocumentsService,
        s3_service_1.S3Service,
        config_1.ConfigService])
], SalesOrderPosReceiptService);
function transferTicketLines(collection, transferMxn) {
    const payments = (0, pos_transfer_payments_util_1.transferPaymentsForResponse)(collection.transfer_payments, transferMxn, collection.transfer_reference);
    if (payments.length > 1) {
        return payments.flatMap((payment, index) => [
            (0, escpos_util_1.compactMoneyLine)(`Transferencia ${index + 1}:`, (0, escpos_util_1.formatMoney)(payment.amount_mxn)),
            ...(0, escpos_util_1.leftLabelLines)(`Ref. ${index + 1}:`, payment.reference),
        ]);
    }
    return [(0, escpos_util_1.compactMoneyLine)('Transferencia:', (0, escpos_util_1.formatMoney)(transferMxn))];
}
function payerTicketLines(collection) {
    const lines = [];
    const transferMxn = Number(collection.amount_transfer_mxn) || 0;
    const cardMxn = Number(collection.amount_card_mxn) || 0;
    const checkMxn = Number(collection.amount_check_mxn) || 0;
    const checkUsd = Number(collection.amount_check_usd) || 0;
    if (transferMxn > 0 && collection.transfer_payer_name) {
        lines.push(...(0, escpos_util_1.leftLabelLines)('Nombre transf.:', collection.transfer_payer_name));
    }
    if (transferMxn > 0 && collection.transfer_payer_business_name) {
        lines.push(...(0, escpos_util_1.leftLabelLines)('Razon social:', collection.transfer_payer_business_name));
    }
    if (cardMxn > 0 && collection.card_payer_name) {
        lines.push(...(0, escpos_util_1.leftLabelLines)('Nombre tarjeta:', collection.card_payer_name));
    }
    if (cardMxn > 0 && collection.card_payer_phone) {
        lines.push(...(0, escpos_util_1.leftLabelLines)('Tel. tarjeta:', collection.card_payer_phone));
    }
    if ((checkMxn > 0 || checkUsd > 0) && collection.check_payer_name) {
        lines.push(...(0, escpos_util_1.leftLabelLines)('Nombre cheque:', collection.check_payer_name));
    }
    if ((checkMxn > 0 || checkUsd > 0) && collection.check_payer_phone) {
        lines.push(...(0, escpos_util_1.leftLabelLines)('Tel. cheque:', collection.check_payer_phone));
    }
    return lines;
}
//# sourceMappingURL=sales-order-pos-receipt.service.js.map