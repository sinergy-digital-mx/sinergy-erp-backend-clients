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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PriceListExportService = void 0;
exports.shortDate = shortDate;
exports.validityText = validityText;
exports.versionValidity = versionValidity;
exports.versionTitle = versionTitle;
const common_1 = require("@nestjs/common");
const ExcelJS = __importStar(require("exceljs"));
const path = __importStar(require("path"));
const pdfmake_1 = __importDefault(require("pdfmake"));
const typeorm_1 = require("typeorm");
const s3_service_1 = require("../../../common/services/s3.service");
const fiscal_tax_policy_util_1 = require("../../billing/utils/fiscal-tax-policy.util");
const price_list_document_renderer_1 = require("../utils/price-list-document.renderer");
const price_list_layout_util_1 = require("../utils/price-list-layout.util");
const price_update_data_service_1 = require("./price-update-data.service");
const price_list_versions_service_1 = require("./price-list-versions.service");
const COLORS = {
    ink: '#0F172A',
    body: '#334155',
    muted: '#64748B',
    line: '#E2E8F0',
    soft: '#F8FAFC',
    band: '#F1F5F9',
    accent: '#0F766E',
    accentSoft: '#E6F4F1',
    draft: '#B45309',
};
const PDF_MIME = 'application/pdf';
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
let PriceListExportService = class PriceListExportService {
    dataSource;
    versions;
    data;
    s3Service;
    fonts = {
        Roboto: {
            normal: path.join(process.cwd(), 'src/_public/fonts/Roboto-Regular.ttf'),
            bold: path.join(process.cwd(), 'src/_public/fonts/Roboto-Bold.ttf'),
            italics: path.join(process.cwd(), 'src/_public/fonts/Roboto-Italic.ttf'),
            bolditalics: path.join(process.cwd(), 'src/_public/fonts/Roboto-BoldItalic.ttf'),
        },
    };
    constructor(dataSource, versions, data, s3Service) {
        this.dataSource = dataSource;
        this.versions = versions;
        this.data = data;
        this.s3Service = s3Service;
    }
    async build(tenantId, versionId, listId, format, options = {}) {
        const exportData = await this.loadData(tenantId, versionId, listId, format === 'pdf' && options.withLogo !== false);
        return this.render(exportData, format);
    }
    render(exportData, format, layout = null, customer = '') {
        if (layout)
            return this.renderLayout(exportData, format, layout, customer);
        return format === 'pdf' ? this.toPdf(exportData) : this.toXlsx(exportData);
    }
    async loadData(tenantId, versionId, listId, withLogo = true) {
        const record = await this.versions.findVersion(tenantId, versionId);
        if (!(0, price_list_versions_service_1.jsonIds)(record.price_list_ids).includes(listId)) {
            throw new common_1.NotFoundException('Esa lista no está en la versión.');
        }
        const list = await this.requireList(tenantId, listId);
        const rows = await this.dataSource.query(`SELECT p.id AS product_id, IFNULL(cat.name, 'Sin categoría') AS category,
              COALESCE(NULLIF(TRIM(p.external_sku), ''), p.sku) AS code,
              p.name, uc.name AS uom, i.price,
              IFNULL(pp.iva_percentage, 0) AS iva, IFNULL(pp.ieps_percentage, 0) AS ieps
       FROM price_list_version_items i
       INNER JOIN products p ON p.id = i.product_id AND p.is_active = 1
       INNER JOIN product_uoms pu ON pu.id = i.product_uom_id
       INNER JOIN uom_catalog uc ON uc.id = pu.uom_catalog_id
       LEFT JOIN categories cat ON cat.id = p.category_id
       LEFT JOIN product_prices pp
         ON pp.product_id = i.product_id
        AND pp.price_list_id = i.price_list_id
        AND pp.product_uom_id = i.product_uom_id
       WHERE i.version_id = ? AND i.price_list_id = ? AND i.price > 0
       ORDER BY (cat.name IS NULL), cat.name, p.name, p.id, pu.is_base DESC, pu.factor ASC`, [versionId, listId]);
        return this.assemble(tenantId, list, rows, withLogo, {
            id: record.id,
            number: Number(record.number),
            name: record.name,
            status: record.status,
            valid_from: record.valid_from ? String(record.valid_from).slice(0, 10) : null,
            valid_to: record.valid_to ? String(record.valid_to).slice(0, 10) : null,
        });
    }
    async loadCurrent(tenantId, listId, withLogo = true) {
        const list = await this.requireList(tenantId, listId);
        const rows = await this.dataSource.query(`SELECT p.id AS product_id, IFNULL(cat.name, 'Sin categoría') AS category,
              COALESCE(NULLIF(TRIM(p.external_sku), ''), p.sku) AS code,
              p.name, uc.name AS uom, pp.price,
              IFNULL(pp.iva_percentage, 0) AS iva, IFNULL(pp.ieps_percentage, 0) AS ieps
       FROM product_prices pp
       INNER JOIN products p ON p.id = pp.product_id AND p.is_active = 1 AND p.tenant_id = ?
       INNER JOIN product_uoms pu ON pu.id = pp.product_uom_id
       INNER JOIN uom_catalog uc ON uc.id = pu.uom_catalog_id
       LEFT JOIN categories cat ON cat.id = p.category_id
       WHERE pp.price_list_id = ? AND pp.price > 0
       ORDER BY (cat.name IS NULL), cat.name, p.name, p.id, pu.is_base DESC, pu.factor ASC`, [tenantId, listId]);
        const version = (await this.versions.currentByList(tenantId)).get(listId) ?? null;
        return this.assemble(tenantId, list, rows, withLogo, version);
    }
    async requireList(tenantId, listId) {
        const [list] = await this.data.loadLists(tenantId, { ids: [listId] });
        if (!list)
            throw new common_1.NotFoundException('Lista de precio no encontrada');
        return list;
    }
    document(exportData, layout, customer = '') {
        return (0, price_list_layout_util_1.buildDocument)(layout, exportData, {
            validity: versionValidity(exportData.version),
            today: shortDate((0, price_list_versions_service_1.todayText)()),
            customer,
        });
    }
    async assemble(tenantId, list, rows, withLogo, version) {
        const iepsEnabled = await (0, fiscal_tax_policy_util_1.loadTenantIepsEnabled)(this.dataSource, tenantId);
        let hasTaxes = false;
        const mapped = rows.map((row) => {
            const price = Number(row.price);
            const iva = Number(row.iva) || 0;
            const ieps = iepsEnabled ? Number(row.ieps) || 0 : 0;
            if (iva > 0 || ieps > 0)
                hasTaxes = true;
            return {
                product_id: row.product_id,
                category: row.category,
                code: row.code,
                name: row.name,
                uom: row.uom,
                price,
                price_with_taxes: Number((price * (1 + iva / 100 + ieps / 100)).toFixed(2)),
            };
        });
        return {
            version,
            list: { id: list.id, name: list.name, label: list.label },
            company: await this.loadCompany(tenantId, withLogo, list.fiscal_configuration_id),
            rows: mapped,
            has_taxes: hasTaxes,
        };
    }
    async renderLayout(exportData, format, layout, customer) {
        const document = this.document(exportData, layout, customer);
        const { company, list } = exportData;
        const filename = `${this.fileBase(exportData)}.${format}`;
        if (format === 'pdf') {
            const definition = (0, price_list_document_renderer_1.documentToPdf)(document, company.logo, `${company.name} · ${list.name}`);
            return { filename, mime: PDF_MIME, buffer: await renderPdf(new pdfmake_1.default(this.fonts), definition) };
        }
        const workbook = new ExcelJS.Workbook();
        workbook.creator = company.name;
        workbook.created = new Date();
        (0, price_list_document_renderer_1.documentToSheet)(document, workbook, workbook.addWorksheet(sheetName(list.name)), company.logo);
        return { filename, mime: XLSX_MIME, buffer: Buffer.from(await workbook.xlsx.writeBuffer()) };
    }
    fileBase(exportData) {
        const slug = (text) => text
            .normalize('NFD')
            .replace(/\p{Diacritic}/gu, '')
            .replace(/[^a-zA-Z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .toLowerCase();
        return `lista-${slug(exportData.list.name) || 'precios'}-${slug(versionTitle(exportData.version))}`;
    }
    async toPdf(exportData) {
        const printer = new pdfmake_1.default(this.fonts);
        const isDraft = exportData.version?.status === 'draft';
        const title = versionTitle(exportData.version);
        const validity = versionValidity(exportData.version);
        const widths = exportData.has_taxes ? [60, '*', 60, 62, 70] : [64, '*', 70, 78];
        const header = [
            { text: 'Código', style: 'th' },
            { text: 'Producto', style: 'th' },
            { text: 'Unidad', style: 'th' },
            { text: 'Precio', style: 'th', alignment: 'right' },
            ...(exportData.has_taxes ? [{ text: 'Con impuestos', style: 'th', alignment: 'right' }] : []),
        ];
        const body = [header];
        const colCount = header.length;
        let lastCategory = '';
        let zebra = false;
        for (const row of exportData.rows) {
            if (row.category !== lastCategory) {
                lastCategory = row.category;
                zebra = false;
                body.push([
                    {
                        text: row.category.toUpperCase(),
                        colSpan: colCount,
                        style: 'category',
                        fillColor: COLORS.accentSoft,
                    },
                    ...Array(colCount - 1).fill({}),
                ]);
            }
            const fill = zebra ? COLORS.soft : null;
            zebra = !zebra;
            body.push([
                { text: row.code, style: 'code', fillColor: fill },
                { text: row.name, style: 'td', fillColor: fill },
                { text: row.uom, style: 'muted', fillColor: fill },
                { text: money(row.price), style: 'price', alignment: 'right', fillColor: fill },
                ...(exportData.has_taxes
                    ? [{ text: money(row.price_with_taxes, 2), style: 'td', alignment: 'right', fillColor: fill }]
                    : []),
            ]);
        }
        if (!exportData.rows.length) {
            body.push([
                { text: 'Esta lista no tiene productos activos con precio.', colSpan: colCount, style: 'muted', margin: [0, 10, 0, 10] },
                ...Array(colCount - 1).fill({}),
            ]);
        }
        const docDefinition = {
            pageSize: 'LETTER',
            pageMargins: [36, 40, 36, 46],
            defaultStyle: { font: 'Roboto', fontSize: 8.5, color: COLORS.body },
            info: { title: `${exportData.list.name} · ${title}` },
            watermark: isDraft ? { text: 'BORRADOR', color: COLORS.draft, opacity: 0.08, bold: true } : undefined,
            content: [
                {
                    columns: [
                        exportData.company.logo
                            ? { image: exportData.company.logo, fit: [110, 46], width: 120 }
                            : { text: exportData.company.name, style: 'company', width: '*' },
                        {
                            width: '*',
                            stack: [
                                { text: 'LISTA DE PRECIOS', style: 'kicker', alignment: 'right' },
                                { text: exportData.list.name, style: 'title', alignment: 'right' },
                                {
                                    text: `${title}${isDraft ? ' · Borrador' : ''}`,
                                    style: 'subtitle',
                                    alignment: 'right',
                                },
                            ],
                        },
                    ],
                },
                {
                    margin: [0, 12, 0, 10],
                    table: {
                        widths: ['*', '*', '*'],
                        body: [
                            [
                                metaCell('Empresa', exportData.company.name),
                                metaCell('Vigencia', validity),
                                metaCell('Productos', String(new Set(exportData.rows.map((row) => row.code)).size)),
                            ],
                        ],
                    },
                    layout: {
                        fillColor: () => COLORS.band,
                        hLineWidth: () => 0,
                        vLineWidth: (index) => (index === 1 || index === 2 ? 1 : 0),
                        vLineColor: () => '#FFFFFF',
                        paddingLeft: () => 10,
                        paddingRight: () => 10,
                        paddingTop: () => 7,
                        paddingBottom: () => 7,
                    },
                },
                {
                    table: { headerRows: 1, widths, body, dontBreakRows: true },
                    layout: {
                        hLineWidth: (index) => (index === 1 ? 1 : 0.4),
                        vLineWidth: () => 0,
                        hLineColor: (index) => (index === 1 ? COLORS.ink : COLORS.line),
                        paddingLeft: () => 6,
                        paddingRight: () => 6,
                        paddingTop: () => 4,
                        paddingBottom: () => 4,
                    },
                },
                {
                    margin: [0, 10, 0, 0],
                    text: exportData.has_taxes
                        ? 'Precios en pesos mexicanos. "Precio" es antes de impuestos; "Con impuestos" ya incluye IVA/IEPS.'
                        : 'Precios en pesos mexicanos.',
                    style: 'note',
                },
            ],
            footer: (current, total) => ({
                margin: [36, 12, 36, 0],
                columns: [
                    { text: `${exportData.company.name} · ${exportData.list.name} · ${validity}`, style: 'footer' },
                    { text: `${current} / ${total}`, style: 'footer', alignment: 'right', width: 50 },
                ],
            }),
            styles: {
                company: { fontSize: 13, bold: true, color: COLORS.ink },
                kicker: { fontSize: 7.5, bold: true, color: COLORS.accent, characterSpacing: 1.2 },
                title: { fontSize: 17, bold: true, color: COLORS.ink, margin: [0, 2, 0, 0] },
                subtitle: { fontSize: 9, color: COLORS.muted, margin: [0, 2, 0, 0] },
                metaLabel: { fontSize: 6.5, bold: true, color: COLORS.muted, characterSpacing: 0.6 },
                metaValue: { fontSize: 9.5, bold: true, color: COLORS.ink, margin: [0, 2, 0, 0] },
                th: { fontSize: 7, bold: true, color: COLORS.ink, characterSpacing: 0.4 },
                category: { fontSize: 7, bold: true, color: COLORS.accent, characterSpacing: 0.8, margin: [0, 1, 0, 1] },
                td: { fontSize: 8.5, color: COLORS.ink },
                code: { fontSize: 7.5, color: COLORS.muted },
                muted: { fontSize: 8, color: COLORS.muted },
                price: { fontSize: 9, bold: true, color: COLORS.ink },
                note: { fontSize: 7.5, color: COLORS.muted, italics: true },
                footer: { fontSize: 7, color: COLORS.muted },
            },
        };
        const buffer = await renderPdf(printer, docDefinition);
        return {
            filename: `${this.fileBase(exportData)}.pdf`,
            mime: PDF_MIME,
            buffer,
        };
    }
    async toXlsx(exportData) {
        const workbook = new ExcelJS.Workbook();
        workbook.creator = exportData.company.name;
        workbook.created = new Date();
        const sheet = workbook.addWorksheet(sheetName(exportData.list.name), {
            views: [{ state: 'frozen', ySplit: 5 }],
            pageSetup: { orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
        });
        const columns = exportData.has_taxes ? 6 : 5;
        sheet.columns = [
            { key: 'category', width: 20 },
            { key: 'code', width: 14 },
            { key: 'name', width: 44 },
            { key: 'uom', width: 14 },
            { key: 'price', width: 14 },
            ...(exportData.has_taxes ? [{ key: 'price_with_taxes', width: 16 }] : []),
        ];
        const lastCol = String.fromCharCode(64 + columns);
        sheet.mergeCells(`A1:${lastCol}1`);
        sheet.getCell('A1').value = `Lista de precios · ${exportData.list.name}`;
        sheet.getCell('A1').font = { size: 15, bold: true, color: { argb: 'FF0F172A' } };
        sheet.mergeCells(`A2:${lastCol}2`);
        sheet.getCell('A2').value = `${exportData.company.name} · ${versionTitle(exportData.version)}${exportData.version?.status === 'draft' ? ' (borrador)' : ''}`;
        sheet.getCell('A2').font = { size: 10, color: { argb: 'FF64748B' } };
        sheet.mergeCells(`A3:${lastCol}3`);
        sheet.getCell('A3').value = `Vigencia: ${versionValidity(exportData.version)}`;
        sheet.getCell('A3').font = { size: 10, bold: true, color: { argb: 'FF0F766E' } };
        const headerRow = sheet.getRow(5);
        headerRow.values = [
            'Categoría',
            'Código',
            'Producto',
            'Unidad',
            'Precio',
            ...(exportData.has_taxes ? ['Con impuestos'] : []),
        ];
        headerRow.height = 20;
        headerRow.eachCell((cell) => {
            cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
            cell.alignment = { vertical: 'middle' };
        });
        exportData.rows.forEach((row, index) => {
            const added = sheet.addRow({
                category: row.category,
                code: row.code,
                name: row.name,
                uom: row.uom,
                price: row.price,
                ...(exportData.has_taxes ? { price_with_taxes: row.price_with_taxes } : {}),
            });
            added.getCell('price').numFmt = '"$"#,##0.00##';
            if (exportData.has_taxes)
                added.getCell('price_with_taxes').numFmt = '"$"#,##0.00';
            added.getCell('price').font = { bold: true };
            if (index % 2 === 1) {
                added.eachCell((cell) => {
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
                });
            }
        });
        sheet.autoFilter = { from: { row: 5, column: 1 }, to: { row: 5, column: columns } };
        const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
        return {
            filename: `${this.fileBase(exportData)}.xlsx`,
            mime: XLSX_MIME,
            buffer,
        };
    }
    async loadCompany(tenantId, withLogo, fiscalId = null) {
        const rows = await this.dataSource.query(`SELECT razon_social, logo
       FROM fiscal_configurations
       WHERE tenant_id = ?
       ORDER BY (id = ?) DESC, use_as_system_logo DESC, (logo IS NULL), (status = 'active') DESC, created_at ASC
       LIMIT 1`, [tenantId, fiscalId ?? '']);
        const row = rows[0];
        let name = row?.razon_social?.trim() || '';
        if (!name) {
            const tenant = await this.dataSource.query(`SELECT name FROM rbac_tenants WHERE id = ? LIMIT 1`, [tenantId]);
            name = tenant[0]?.name ?? '';
        }
        let logo = null;
        if (withLogo && row?.logo) {
            try {
                const signedUrl = await this.s3Service.getSignedUrl(row.logo, 900);
                const response = await fetch(signedUrl);
                if (response.ok) {
                    const type = response.headers.get('content-type') || 'image/png';
                    if (/png|jpe?g/i.test(type)) {
                        const buffer = Buffer.from(await response.arrayBuffer());
                        logo = `data:${type};base64,${buffer.toString('base64')}`;
                    }
                }
            }
            catch {
                logo = null;
            }
        }
        return { name, logo };
    }
};
exports.PriceListExportService = PriceListExportService;
exports.PriceListExportService = PriceListExportService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource,
        price_list_versions_service_1.PriceListVersionsService,
        price_update_data_service_1.PriceUpdateDataService,
        s3_service_1.S3Service])
], PriceListExportService);
function metaCell(label, value) {
    return {
        stack: [
            { text: label.toUpperCase(), style: 'metaLabel' },
            { text: value, style: 'metaValue' },
        ],
    };
}
function money(value, maxDecimals = 4) {
    return `$${value.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: maxDecimals })}`;
}
function shortDate(value) {
    if (!value)
        return '';
    const [y, m, d] = value.slice(0, 10).split('-').map(Number);
    if (!y || !m || !d)
        return value;
    return `${MONTHS[m - 1]} ${d} ${String(y).slice(-2)}`;
}
function validityText(from, to) {
    if (from && to)
        return `${shortDate(from)} – ${shortDate(to)}`;
    if (from)
        return `Desde ${shortDate(from)}`;
    return 'Sin vigencia';
}
function versionValidity(version) {
    return version ? validityText(version.valid_from, version.valid_to) : `Precios al ${shortDate((0, price_list_versions_service_1.todayText)())}`;
}
function versionTitle(version) {
    return version ? version.name : shortDate((0, price_list_versions_service_1.todayText)());
}
function sheetName(name) {
    return name.replace(/[\\/*?:[\]]/g, ' ').slice(0, 31) || 'Lista';
}
function renderPdf(printer, docDefinition) {
    return new Promise((resolve, reject) => {
        try {
            const pdfDoc = printer.createPdfKitDocument(docDefinition);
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
//# sourceMappingURL=price-list-export.service.js.map