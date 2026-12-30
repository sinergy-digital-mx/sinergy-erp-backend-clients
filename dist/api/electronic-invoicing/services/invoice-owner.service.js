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
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceOwnerService = exports.canKeepInvoice = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const pdf_text_util_1 = require("../../../common/utils/pdf-text.util");
const invoice_owner_util_1 = require("../utils/invoice-owner.util");
const CUSTOMER_NAME = "COALESCE(NULLIF(c.fiscal_razon_social, ''), NULLIF(c.company_name, ''), TRIM(CONCAT(c.name, ' ', COALESCE(c.lastname, ''))))";
const VENDOR_NAME = "COALESCE(NULLIF(v.razon_social, ''), NULLIF(v.legal_name, ''), NULLIF(v.company_name, ''), v.name)";
const rfcSql = (column) => `UPPER(REPLACE(REPLACE(${column}, ' ', ''), '-', ''))`;
const canKeepInvoice = (error) => error instanceof common_1.ConflictException && error.getResponse().can_keep === true;
exports.canKeepInvoice = canKeepInvoice;
let InvoiceOwnerService = class InvoiceOwnerService {
    dataSource;
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async assertSale(tenantId, orderId, files) {
        const order = await this.order(`SELECT f.id AS fiscal_id, f.rfc AS fiscal_rfc, f.razon_social AS fiscal_name,
              c.fiscal_rfc AS party_rfc, ${CUSTOMER_NAME} AS party_name
       FROM inv_s_sales_orders o
       LEFT JOIN fiscal_configurations f ON f.id = o.fiscal_configuration_id
       LEFT JOIN customers c ON c.id = o.customer_id
       WHERE o.id = ? AND o.tenant_id = ?`, [orderId, tenantId]);
        await this.assert('sale', tenantId, order, files);
    }
    async assertPurchase(tenantId, orderId, file, isInvoice) {
        const isXml = /\.xml$/i.test(file.originalname ?? '') || file.buffer.subarray(0, 200).toString('utf8').includes('<?xml');
        if (!isXml && !isInvoice)
            return;
        const order = await this.order(`SELECT f.id AS fiscal_id, f.rfc AS fiscal_rfc, f.razon_social AS fiscal_name,
              COALESCE(NULLIF(v.rfc, ''), v.tax_id) AS party_rfc, ${VENDOR_NAME} AS party_name
       FROM inv_s_purchase_order_batch o
       LEFT JOIN fiscal_configurations f ON f.id = o.fiscal_configuration_id
       LEFT JOIN vendors v ON v.id = o.vendor_id
       WHERE o.id = ? AND o.tenant_id = ?`, [orderId, tenantId]);
        await this.assert('purchase', tenantId, order, isXml ? { xml: file } : { pdf: file });
    }
    async order(sql, params) {
        const [row] = (await this.dataSource.query(sql, params));
        return row ?? null;
    }
    async assert(kind, tenantId, order, files) {
        if (!order)
            return;
        const cfdi = files.xml ? (0, invoice_owner_util_1.readParties)(files.xml.buffer.toString('utf8')) : null;
        const found = cfdi
            ? await this.fromXml(kind, tenantId, order, cfdi)
            : files.pdf
                ? await this.fromPdf(kind, tenantId, order, files.pdf)
                : null;
        if (found)
            throw new common_1.ConflictException(found);
    }
    async fromXml(kind, tenantId, order, cfdi) {
        const sale = kind === 'sale';
        const issuer = { rfc: cfdi.issuer_rfc, name: cfdi.issuer_name || cfdi.issuer_rfc };
        const receiver = { rfc: cfdi.receiver_rfc, name: cfdi.receiver_name || cfdi.receiver_rfc };
        const [company, party] = sale ? [issuer, receiver] : [receiver, issuer];
        const expectedCompany = { rfc: (0, invoice_owner_util_1.cleanRfc)(order.fiscal_rfc), name: order.fiscal_name ?? '' };
        const expectedParty = { rfc: (0, invoice_owner_util_1.cleanRfc)(order.party_rfc), name: order.party_name ?? '' };
        const base = {
            code: 'INVOICE_OWNER_MISMATCH',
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
        if (!expectedParty.rfc || party.rfc === expectedParty.rfc)
            return null;
        if (invoice_owner_util_1.GENERIC_RFCS.includes(party.rfc) || invoice_owner_util_1.GENERIC_RFCS.includes(expectedParty.rfc))
            return null;
        const known = await this.knownParty(kind, tenantId, party.rfc);
        const owner = { rfc: party.rfc, name: known ?? party.name };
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
    async fromPdf(kind, tenantId, order, file) {
        const expected = { rfc: (0, invoice_owner_util_1.cleanRfc)(order.party_rfc), name: order.party_name ?? '' };
        if (!expected.rfc || invoice_owner_util_1.GENERIC_RFCS.includes(expected.rfc))
            return null;
        const rfcs = (0, invoice_owner_util_1.rfcsIn)((await (0, pdf_text_util_1.pdfLines)(file.buffer)).join('\n'));
        if (!rfcs.length || rfcs.includes(expected.rfc))
            return null;
        const ours = await this.ownCompanies(tenantId);
        for (const rfc of rfcs) {
            if (ours.has(rfc))
                continue;
            const name = await this.knownParty(kind, tenantId, rfc);
            if (!name)
                continue;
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
    async ownCompanies(tenantId) {
        const rows = await this.dataSource.query('SELECT id, rfc, razon_social AS name FROM fiscal_configurations WHERE tenant_id = ?', [tenantId]);
        return new Map(rows.map((row) => [(0, invoice_owner_util_1.cleanRfc)(row.rfc), { id: row.id, name: row.name }]));
    }
    async knownParty(kind, tenantId, rfc) {
        const [row] = (await this.dataSource.query(kind === 'sale'
            ? `SELECT ${CUSTOMER_NAME} AS name FROM customers c WHERE c.tenant_id = ? AND ${rfcSql('c.fiscal_rfc')} = ? LIMIT 1`
            : `SELECT ${VENDOR_NAME} AS name FROM vendors v WHERE v.tenant_id = ? AND ${rfcSql("COALESCE(NULLIF(v.rfc, ''), v.tax_id)")} = ? LIMIT 1`, [tenantId, rfc]));
        return row?.name ?? null;
    }
    async suggest(kind, tenantId, fiscalId, rfc, total) {
        if (!fiscalId)
            return [];
        const params = [tenantId, fiscalId, rfc, total ?? 0];
        const rows = await this.dataSource.query(kind === 'sale'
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
             ORDER BY ABS(COALESCE(NULLIF(o.received_total, 0), o.requested_total, 0) - ?), o.created_at DESC LIMIT 5`, params);
        return rows.map((row) => ({
            order_id: row.id,
            folio: row.folio,
            name: row.name,
            total: Number(row.total),
            date: row.date,
            same_total: total !== null && Math.abs(Number(row.total) - total) < 1,
        }));
    }
};
exports.InvoiceOwnerService = InvoiceOwnerService;
exports.InvoiceOwnerService = InvoiceOwnerService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], InvoiceOwnerService);
//# sourceMappingURL=invoice-owner.service.js.map