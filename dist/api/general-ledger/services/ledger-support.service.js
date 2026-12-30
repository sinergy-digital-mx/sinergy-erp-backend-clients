"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LedgerSupportService = void 0;
const common_1 = require("@nestjs/common");
const jszip_1 = __importDefault(require("jszip"));
const typeorm_1 = require("typeorm");
const excel_export_util_1 = require("../../../common/utils/excel-export.util");
const pdf_text_util_1 = require("../../../common/utils/pdf-text.util");
const s3_service_1 = require("../../../common/services/s3.service");
const ledger_entry_document_entity_1 = require("../../../entities/general-ledger/ledger-entry-document.entity");
const ledger_entry_file_entity_1 = require("../../../entities/general-ledger/ledger-entry-file.entity");
const received_invoice_entity_1 = require("../../../entities/general-ledger/received-invoice.entity");
const electronic_invoice_pdf_service_1 = require("../../electronic-invoicing/services/electronic-invoice-pdf.service");
const invoice_owner_util_1 = require("../../electronic-invoicing/utils/invoice-owner.util");
const bank_match_util_1 = require("../utils/bank-match.util");
const entry_pdf_util_1 = require("../utils/entry-pdf.util");
const ledger_postings_util_1 = require("../utils/ledger-postings.util");
const received_cfdi_util_1 = require("../utils/received-cfdi.util");
const ledger_banks_service_1 = require("./ledger-banks.service");
const ledger_entries_service_1 = require("./ledger-entries.service");
const ledger_setup_service_1 = require("./ledger-setup.service");
const RECEIPT_TYPES = {
    pdf: 'application/pdf',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
};
const MAX_ZIP = 400;
let LedgerSupportService = class LedgerSupportService {
    dataSource;
    setup;
    entries;
    s3;
    invoicePdf;
    constructor(dataSource, setup, entries, s3, invoicePdf) {
        this.dataSource = dataSource;
        this.setup = setup;
        this.entries = entries;
        this.s3 = s3;
        this.invoicePdf = invoicePdf;
    }
    async entryFiles(tenantId, entryId) {
        await this.entries.detail(tenantId, entryId);
        const documents = await this.dataSource
            .getRepository(ledger_entry_document_entity_1.LedgerEntryDocument)
            .find({ where: { entry_id: entryId }, select: ['id', 'source_type', 'source_id'] });
        const rows = await this.filesOf(tenantId, [{ entry_id: entryId, documents }]);
        return (rows.get(entryId) ?? []).map(({ s3_key, ...row }) => row);
    }
    async addFiles(tenantId, userId, entryId, files) {
        const entry = await this.entries.detail(tenantId, entryId);
        if (!files?.length)
            throw new common_1.BadRequestException('Elige al menos un archivo');
        for (const file of files)
            mimeOf(file);
        for (const file of files)
            await this.storeFile(tenantId, userId, entry.id, entry.documents[0], file);
        return this.entryFiles(tenantId, entryId);
    }
    async download(tenantId, id) {
        const file = await this.file(tenantId, id);
        return { file, buffer: await this.s3.getFileBuffer(file.s3_key) };
    }
    async removeFile(tenantId, id) {
        const file = await this.file(tenantId, id);
        await this.dataSource.getRepository(ledger_entry_file_entity_1.LedgerEntryFile).delete(file.id);
        await this.s3.deleteFile(file.s3_key).catch(() => undefined);
    }
    async refund(tenantId, fiscalId, period) {
        const settings = await this.setup.requireSettings(tenantId, fiscalId);
        const { from, to } = (0, ledger_banks_service_1.monthRange)(period);
        const money = [settings.accounts.bank_transfer, settings.accounts.bank_card, settings.accounts.bank_check, settings.accounts.cash];
        const rows = await this.dataSource.query(`SELECT e.id, e.type, e.number, e.status, DATE_FORMAT(e.date, '%Y-%m-%d') AS date, e.concept,
              SUM(CASE WHEN l.account_id = ? THEN l.debit - l.credit ELSE 0 END) AS vat,
              SUM(CASE WHEN l.account_id IN (?) OR a.sat_code LIKE '101%' OR a.sat_code LIKE '102%' THEN l.credit - l.debit ELSE 0 END) AS paid
       FROM gl_entries e
       JOIN gl_entry_lines l ON l.entry_id = e.id
       JOIN gl_accounts a ON a.id = l.account_id
       WHERE e.fiscal_configuration_id = ? AND e.status <> 'cancelled' AND e.date BETWEEN ? AND ?
         AND COALESCE(e.rule_key, '') <> 'vat_settlement'
       GROUP BY e.id HAVING vat > 0 AND paid > 0 ORDER BY e.date, e.number`, [settings.accounts.input_vat_paid, money.filter(Boolean), fiscalId, from, to]);
        if (!rows.length)
            return [];
        const ids = rows.map((row) => row.id);
        const documents = await this.dataSource.getRepository(ledger_entry_document_entity_1.LedgerEntryDocument).find({ where: { entry_id: (0, typeorm_1.In)(ids) }, order: { date: 'ASC' } });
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
            const invoice = own.length && covered === own.length ? 'ok' : 'missing';
            const complement = !found.length
                ? 'unknown'
                : !credit.length
                    ? invoice === 'ok'
                        ? 'none'
                        : 'unknown'
                    : credit.every((item) => settled.has(item.uuid))
                        ? 'ok'
                        : 'missing';
            const receipts = files.get(row.id) ?? [];
            const receipt = receipts.length ? 'ok' : 'missing';
            return {
                entry_id: row.id,
                type: row.type,
                number: row.number,
                status: row.status,
                date: row.date,
                concept: row.concept,
                name: own[0]?.name ?? row.concept,
                rfc: own[0]?.rfc ?? null,
                paid: (0, ledger_postings_util_1.round2)(Number(row.paid)),
                vat: (0, ledger_postings_util_1.round2)(Number(row.vat)),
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
    async receive(tenantId, userId, fiscalId, period, files) {
        if (!files?.length)
            throw new common_1.BadRequestException('Elige al menos un archivo');
        const results = new Map();
        const name = (file) => fileName(file.originalname);
        const isXml = (file) => /\.xml$/i.test(file.originalname);
        for (const file of files.filter(isXml)) {
            try {
                results.set(file, { file: name(file), ...(await this.storeXml(tenantId, fiscalId, file.buffer.toString('utf8'))) });
            }
            catch (error) {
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
                }
                catch (error) {
                    results.set(file, { file: name(file), result: 'error', detail: messageOf(error, 'No se pudo guardar') });
                }
            }
        }
        return files.map((file) => results.get(file));
    }
    async zip(tenantId, fiscalId, period, ids) {
        const fiscal = await this.setup.assertFiscal(tenantId, fiscalId);
        const all = await this.refund(tenantId, fiscalId, period);
        const rows = ids.length ? all.filter((row) => ids.includes(row.entry_id)) : all;
        if (!rows.length)
            throw new common_1.BadRequestException('No hay pagos con IVA en este mes');
        if (rows.length > MAX_ZIP)
            throw new common_1.BadRequestException(`Elige hasta ${MAX_ZIP} pagos a la vez`);
        const zip = new jszip_1.default();
        const uuids = rows.flatMap((row) => row.invoices.map((invoice) => invoice.uuid));
        const [xmls, complements, purchasePdfs] = await Promise.all([
            this.xmlOf(fiscalId, uuids),
            this.complementsOf(fiscalId, uuids),
            this.purchasePdfs(fiscalId, uuids),
        ]);
        const complementXml = await this.xmlOf(fiscalId, [...new Set([...complements.values()].flat())]);
        for (let index = 0; index < rows.length; index += 6) {
            await Promise.all(rows.slice(index, index + 6).map((row, offset) => this.addFolder(zip, tenantId, fiscal, row, index + offset + 1, { xmls, complements, complementXml, purchasePdfs })));
        }
        zip.file('Relacion.xlsx', await refundExcel(fiscal, period, rows));
        const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
        return { buffer, filename: `devolucion-iva-${(0, invoice_owner_util_1.cleanRfc)(fiscal.rfc)}-${period}.zip` };
    }
    async addFolder(zip, tenantId, fiscal, row, position, sources) {
        const entry = await this.entries.detail(tenantId, row.entry_id);
        const folder = zip.folder(`${String(position).padStart(3, '0')} ${safe(`${(0, ledger_banks_service_1.entryName)(row)} ${row.name}`)}`);
        folder.file('1 Poliza.pdf', await (0, entry_pdf_util_1.entryPdf)({
            company: fiscal.razon_social,
            rfc: fiscal.rfc,
            title: (0, ledger_banks_service_1.entryName)(row),
            date: row.date,
            concept: row.concept,
            status: row.status === 'posted' ? 'Contabilizada' : 'Borrador',
            lines: entry.lines,
            documents: entry.documents,
        }));
        const complements = new Set();
        for (const invoice of row.invoices) {
            const label = safe(invoice.folio || invoice.uuid.slice(0, 8));
            const xml = sources.xmls.get(invoice.uuid);
            if (xml) {
                folder.file(`2 Factura ${label}.xml`, xml);
                const uploaded = sources.purchasePdfs.get(invoice.uuid);
                const pdf = uploaded
                    ? await this.s3.getFileBuffer(uploaded).catch(() => null)
                    : await this.invoicePdf.renderReceived(xml, fiscal).catch(() => null);
                if (pdf)
                    folder.file(`2 Factura ${label}.pdf`, pdf);
            }
            (sources.complements.get(invoice.uuid) ?? []).forEach((uuid) => complements.add(uuid));
        }
        for (const uuid of complements) {
            const xml = sources.complementXml.get(uuid);
            if (!xml)
                continue;
            folder.file(`3 Complemento de pago ${uuid.slice(0, 8)}.xml`, xml);
            const pdf = await this.invoicePdf.renderReceived(xml, fiscal).catch(() => null);
            if (pdf)
                folder.file(`3 Complemento de pago ${uuid.slice(0, 8)}.pdf`, pdf);
        }
        const files = await this.dataSource.getRepository(ledger_entry_file_entity_1.LedgerEntryFile).find({ where: { id: (0, typeorm_1.In)(row.files.map((file) => file.id)) } });
        for (const [index, file] of files.entries()) {
            const buffer = await this.s3.getFileBuffer(file.s3_key).catch(() => null);
            if (buffer)
                folder.file(`4 Comprobante ${index + 1} ${safe(file.file_name.replace(/\.[^.]+$/, ''))}.${extension(file.file_name)}`, buffer);
        }
    }
    async placeReceipt(tenantId, userId, rows, taken, file) {
        const type = mimeOf(file);
        const lines = type === 'application/pdf' ? await (0, pdf_text_util_1.pdfLines)(file.buffer) : [];
        const text = lines.join('\n');
        if (!text)
            return { result: 'unmatched', detail: 'Es una foto o un escaneo: súbelo desde el renglón de su pago' };
        const amounts = new Set((text.match(/\d{1,3}(?:,\d{3})+\.\d{2}|\d+\.\d{2}/g) ?? []).map((value) => Number(value.replace(/,/g, ''))));
        const options = rows
            .filter((row) => !taken.has(row.entry_id) && amounts.has(row.paid))
            .map((row) => ({ row, score: (0, bank_match_util_1.commonWords)(text, `${row.name} ${row.rfc ?? ''} ${row.invoices.map((item) => item.folio).join(' ')}`) }))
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
        const document = await this.dataSource.getRepository(ledger_entry_document_entity_1.LedgerEntryDocument).findOneBy({ entry_id: chosen.entry_id });
        await this.storeFile(tenantId, userId, chosen.entry_id, document, file);
        taken.add(chosen.entry_id);
        return { result: 'receipt', detail: `${(0, ledger_banks_service_1.entryName)(chosen)} · ${chosen.name}` };
    }
    async storeXml(tenantId, fiscalId, xml) {
        let summary;
        try {
            summary = (0, received_cfdi_util_1.summarizeReceived)(xml);
        }
        catch {
            return { result: 'error', detail: 'No es el XML de una factura timbrada' };
        }
        const { receiver_rfc, ...values } = summary;
        if (!['I', 'E', 'P'].includes(values.type))
            return { result: 'error', detail: 'No es una factura, nota de crédito ni complemento' };
        const companies = await this.dataSource.query('SELECT id, rfc, razon_social FROM fiscal_configurations WHERE tenant_id = ?', [tenantId]);
        const owner = companies.find((company) => (0, invoice_owner_util_1.cleanRfc)(company.rfc) === receiver_rfc);
        if (!owner) {
            const issuer = companies.find((company) => (0, invoice_owner_util_1.cleanRfc)(company.rfc) === values.rfc);
            return {
                result: 'error',
                detail: issuer ? `La emitió ${issuer.razon_social}: es una venta, no un gasto` : `Está a nombre de ${receiver_rfc}, que no es de esta empresa`,
            };
        }
        const repo = this.dataSource.getRepository(received_invoice_entity_1.ReceivedInvoice);
        await repo
            .createQueryBuilder()
            .insert()
            .values({ ...values, xml, tenant_id: tenantId, fiscal_configuration_id: owner.id })
            .orIgnore()
            .updateEntity(false)
            .execute();
        if (values.type === 'I')
            await this.linkPurchase(tenantId, owner.id, values);
        const label = `${values.name} ${values.folio}`;
        return {
            result: values.type === 'I' ? 'invoice' : values.type === 'P' ? 'complement' : 'credit_note',
            detail: owner.id === fiscalId ? label : `Es de ${owner.razon_social}: se guardó en esa razón social`,
        };
    }
    async linkPurchase(tenantId, fiscalId, invoice) {
        const orders = await this.dataSource.query(`SELECT o.id FROM inv_s_purchase_order_batch o JOIN vendors v ON v.id = o.vendor_id
       WHERE o.tenant_id = ? AND o.fiscal_configuration_id = ? AND o.general_status <> 'Cancelada'
         AND UPPER(REPLACE(REPLACE(COALESCE(NULLIF(v.rfc, ''), v.tax_id, ''), ' ', ''), '-', '')) = ?
         AND ABS(COALESCE(NULLIF(o.received_total, 0), o.requested_total, 0) - ?) < 0.02
         AND NOT EXISTS (SELECT 1 FROM sat_received_invoices r WHERE r.purchase_order_id = o.id) LIMIT 2`, [tenantId, fiscalId, invoice.rfc, invoice.total]);
        if (orders.length !== 1)
            return;
        await this.dataSource.query('UPDATE sat_received_invoices SET purchase_order_id = ? WHERE fiscal_configuration_id = ? AND uuid = ? AND purchase_order_id IS NULL', [orders[0].id, fiscalId, invoice.uuid]);
    }
    async storeFile(tenantId, userId, entryId, document, file) {
        const name = fileName(file.originalname);
        const type = mimeOf(file);
        const key = await this.s3.uploadEntityFile(tenantId, 'ledger_entries', entryId, 'receipts', file.buffer, name, type);
        await this.dataSource.getRepository(ledger_entry_file_entity_1.LedgerEntryFile).insert({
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
    async file(tenantId, id) {
        const file = await this.dataSource.getRepository(ledger_entry_file_entity_1.LedgerEntryFile).findOneBy({ id, tenant_id: tenantId });
        if (!file)
            throw new common_1.NotFoundException('No se encontró el archivo');
        return file;
    }
    async filesOf(tenantId, entries) {
        const sources = new Map();
        for (const entry of entries) {
            for (const document of entry.documents)
                sources.set(`${document.source_type}|${document.source_id}`, entry.entry_id);
        }
        const sourceIds = [...sources.keys()].map((key) => key.split('|')[1]);
        const rows = await this.dataSource
            .getRepository(ledger_entry_file_entity_1.LedgerEntryFile)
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
    async invoicesOf(fiscalId, documents) {
        const uuids = documents.flatMap((document) => (document.uuid ? [document.uuid.toUpperCase()] : []));
        const payments = documents.filter((document) => document.source_type === 'vendor_payment').map((document) => document.source_id);
        const [direct, bought] = await Promise.all([
            uuids.length
                ? this.dataSource.query(`SELECT uuid, folio, payment_method FROM sat_received_invoices
             WHERE fiscal_configuration_id = ? AND type = 'I' AND cancelled_at IS NULL AND uuid IN (?)`, [fiscalId, uuids])
                : [],
            (payments.length
                ? this.dataSource.query(`SELECT p.id AS payment_id, r.uuid, r.folio, r.payment_method
             FROM inv_s_purchase_order_payments p JOIN sat_received_invoices r ON r.purchase_order_id = p.purchase_order_batch_id
             WHERE p.id IN (?) AND r.fiscal_configuration_id = ? AND r.type = 'I' AND r.cancelled_at IS NULL`, [payments, fiscalId])
                : []),
        ]);
        const result = new Map();
        for (const document of documents) {
            const own = direct.filter((row) => row.uuid === document.uuid?.toUpperCase());
            const purchase = document.source_type === 'vendor_payment' ? bought.filter((row) => row.payment_id === document.source_id) : [];
            result.set(document.id, [...own, ...purchase]);
        }
        return result;
    }
    async complementsOf(fiscalId, uuids) {
        const result = new Map();
        if (!uuids.length)
            return result;
        const rows = await this.dataSource.query(`SELECT i.uuid AS invoice, c.uuid AS complement FROM sat_received_invoices i
       JOIN sat_received_invoices c ON c.fiscal_configuration_id = i.fiscal_configuration_id AND c.type = 'P'
         AND c.rfc = i.rfc AND c.cancelled_at IS NULL AND c.xml LIKE CONCAT('%', i.uuid, '%')
       WHERE i.fiscal_configuration_id = ? AND i.uuid IN (?) AND i.payment_method = 'PPD'`, [fiscalId, uuids]);
        for (const row of rows)
            result.set(row.invoice, [...(result.get(row.invoice) ?? []), row.complement]);
        return result;
    }
    async xmlOf(fiscalId, uuids) {
        if (!uuids.length)
            return new Map();
        const rows = await this.dataSource.query('SELECT uuid, xml FROM sat_received_invoices WHERE fiscal_configuration_id = ? AND uuid IN (?)', [fiscalId, uuids]);
        return new Map(rows.map((row) => [row.uuid, row.xml]));
    }
    async purchasePdfs(fiscalId, uuids) {
        if (!uuids.length)
            return new Map();
        const rows = await this.dataSource.query(`SELECT r.uuid, MAX(d.file_path) AS file_path FROM sat_received_invoices r
       JOIN inv_s_purchase_order_documents d ON d.purchase_order_batch_id = r.purchase_order_id AND d.mime_type = 'application/pdf'
       JOIN inv_s_purchase_order_document_types t ON t.id = d.document_type_id AND t.name = 'FACTURA'
       WHERE r.fiscal_configuration_id = ? AND r.uuid IN (?) GROUP BY r.uuid HAVING COUNT(*) = 1`, [fiscalId, uuids]);
        return new Map(rows.map((row) => [row.uuid, row.file_path]));
    }
};
exports.LedgerSupportService = LedgerSupportService;
exports.LedgerSupportService = LedgerSupportService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        ledger_setup_service_1.LedgerSetupService,
        ledger_entries_service_1.LedgerEntriesService,
        s3_service_1.S3Service,
        electronic_invoice_pdf_service_1.ElectronicInvoicePdfService])
], LedgerSupportService);
const unique = (rows) => [...new Map(rows.map((row) => [row.uuid, row])).values()];
function group(rows, key) {
    const result = new Map();
    for (const row of rows)
        result.set(key(row), [...(result.get(key(row)) ?? []), row]);
    return result;
}
const extension = (name) => /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase() ?? '';
function mimeOf(file) {
    const type = RECEIPT_TYPES[extension(file.originalname)];
    if (!type)
        throw new common_1.BadRequestException('El comprobante debe ser PDF, JPG, PNG o WEBP');
    return type;
}
const fileName = (name) => Buffer.from(name, 'latin1').toString('utf8').slice(-200);
const safe = (name) => name
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 70)
    .replace(/[. ]+$/, '');
const messageOf = (error, fallback) => (error instanceof common_1.BadRequestException ? error.message : fallback);
function refundExcel(fiscal, period, rows) {
    const label = { ok: 'Sí', missing: 'Falta', none: 'No aplica', unknown: 'Falta la factura' };
    return (0, excel_export_util_1.buildStyledExcelWorkbook)([
        {
            sheetName: 'Relación',
            title: 'Pagos con IVA para devolución',
            subtitle: (0, excel_export_util_1.buildExportSubtitle)([`${fiscal.razon_social} · ${fiscal.rfc}`, `Periodo ${period}`]),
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
                date: (0, ledger_postings_util_1.shortDate)(row.date),
                entry: (0, ledger_banks_service_1.entryName)(row),
                rfc: row.rfc ?? '',
                invoices: row.invoices.map((invoice) => invoice.folio || invoice.uuid).join(', '),
                invoice: label[row.invoice],
                complement: label[row.complement],
                receipt: label[row.receipt],
            })),
        },
    ]);
}
//# sourceMappingURL=ledger-support.service.js.map