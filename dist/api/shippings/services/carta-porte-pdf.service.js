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
var CartaPortePdfService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CartaPortePdfService = void 0;
const common_1 = require("@nestjs/common");
const pdfmake_1 = __importDefault(require("pdfmake"));
const path = __importStar(require("path"));
const s3_service_1 = require("../../../common/services/s3.service");
const cfdi_xml_parser_1 = require("../../electronic-invoicing/utils/cfdi-xml.parser");
const cfdi_qr_util_1 = require("../../electronic-invoicing/utils/cfdi-qr.util");
const cfdi_catalog_labels_1 = require("../../electronic-invoicing/utils/cfdi-catalog-labels");
const carta_porte_service_1 = require("./carta-porte.service");
let CartaPortePdfService = CartaPortePdfService_1 = class CartaPortePdfService {
    cartaPorte;
    s3Service;
    logger = new common_1.Logger(CartaPortePdfService_1.name);
    brandText = '#3d5a73';
    sectionBg = '#e8f1f6';
    panelBg = '#f3f7fa';
    borderColor = '#d4e0ea';
    fonts = {
        Roboto: {
            normal: path.join(process.cwd(), 'src/_public/fonts/Roboto-Regular.ttf'),
            bold: path.join(process.cwd(), 'src/_public/fonts/Roboto-Bold.ttf'),
            italics: path.join(process.cwd(), 'src/_public/fonts/Roboto-Italic.ttf'),
            bolditalics: path.join(process.cwd(), 'src/_public/fonts/Roboto-BoldItalic.ttf'),
        },
    };
    constructor(cartaPorte, s3Service) {
        this.cartaPorte = cartaPorte;
        this.s3Service = s3Service;
    }
    async generate(id, tenantId) {
        const shipping = await this.cartaPorte.loadForPdf(id, tenantId);
        const buffer = await this.render(shipping);
        const folio = shipping.folio || shipping.carta_porte_uuid?.slice(0, 8) || shipping.id.slice(0, 8);
        return { buffer, filename: `carta-porte-${folio}.pdf` };
    }
    async render(shipping) {
        const xml = shipping.carta_porte_xml || '';
        const cfdi = (0, cfdi_xml_parser_1.parseCfdiXmlForPdf)(xml);
        const cp = parseCartaPorte(xml);
        const branch = shipping.origin_billing_branch;
        const fiscal = branch?.fiscal_configuration;
        const logo = await this.getLogoImage(fiscal?.logo);
        const isDemo = shipping.carta_porte_environment === 'demo';
        const qr = cfdi.timbre.uuid ? await (0, cfdi_qr_util_1.generateCfdiQrDataUrl)((0, cfdi_qr_util_1.buildCfdiVerificationUrl)(cfdi)) : null;
        const emisorAddress = [branch?.address, branch?.city, branch?.state, branch?.postal_code ? `C.P. ${branch.postal_code}` : '']
            .filter(Boolean)
            .join(', ');
        const documents = this.tripDocuments(shipping);
        const doc = {
            pageSize: 'LETTER',
            pageMargins: [24, 22, 24, 22],
            content: [
                ...(isDemo
                    ? [{ text: 'TIMBRADA EN FINKOK DEMO — sin validez fiscal', style: 'demoBanner', margin: [0, 0, 0, 8] }]
                    : []),
                {
                    table: {
                        widths: [64, '*', 222],
                        body: [[
                                logo
                                    ? { image: logo, fit: [66, 48], alignment: 'center', margin: [0, 4, 4, 0] }
                                    : { text: '' },
                                {
                                    stack: [
                                        { text: cfdi.emisor.nombre || fiscal?.razon_social || '', style: 'issuerName' },
                                        ...(emisorAddress ? [{ text: emisorAddress, style: 'issuerMeta' }] : []),
                                        { text: `RFC: ${cfdi.emisor.rfc}`, style: 'issuerMeta' },
                                        { text: `Régimen fiscal: ${(0, cfdi_catalog_labels_1.labelRegimenFiscal)(cfdi.emisor.regimenFiscal)}`, style: 'issuerMeta' },
                                        { text: `Lugar de expedición: ${cfdi.lugarExpedicion}`, style: 'issuerMeta' },
                                    ],
                                    margin: [4, 2, 8, 0],
                                },
                                this.box('CARTA PORTE · TRASLADO', [
                                    ['Viaje', shipping.folio || cfdi.folio || '—'],
                                    ['Folio fiscal (UUID)', cfdi.timbre.uuid || '—'],
                                    ['IdCCP', cp.idCcp || '—'],
                                    ['Fecha de emisión', formatDateTime(cfdi.fecha)],
                                    ['Fecha de timbrado', formatDateTime(cfdi.timbre.fechaTimbrado)],
                                    ['Comprobante', 'T - Traslado'],
                                    ['Versión', `CFDI ${cfdi.version || '4.0'} · Carta Porte 3.1`],
                                ]),
                            ]],
                    },
                    layout: 'noBorders',
                    margin: [0, 0, 0, 8],
                },
                this.sectionBar('RECEPTOR'),
                this.pairs([
                    ['Nombre', { text: cfdi.receptor.nombre, bold: true }],
                    ['RFC', cfdi.receptor.rfc],
                    ['Domicilio fiscal (CP)', cfdi.receptor.domicilioFiscalReceptor || '—'],
                    ['Régimen fiscal', (0, cfdi_catalog_labels_1.labelRegimenFiscal)(cfdi.receptor.regimenFiscalReceptor)],
                    ['Uso CFDI', (0, cfdi_catalog_labels_1.labelUsoCfdi)(cfdi.receptor.usoCfdi)],
                    ['Transporte internacional', 'No'],
                ]),
                this.sectionBar(`RUTA · ${formatKm(cp.totalDistRec)} recorridos`),
                {
                    table: {
                        headerRows: 1,
                        widths: [52, '*', 150, 74, 46],
                        body: [
                            ['Tipo', 'Remitente / destinatario', 'Domicilio', 'Salida / llegada', 'Km'].map((t) => ({ text: t, style: 'th' })),
                            ...cp.ubicaciones.map((u) => [
                                { text: `${u.tipo}\n${u.id}`, style: 'td', bold: true },
                                { text: `${u.nombre}\n${u.rfc}`, style: 'td' },
                                { text: `${u.domicilio}${u.cp ? `, C.P. ${u.cp}` : ''}`, style: 'td' },
                                { text: formatDateTime(u.fecha), style: 'td' },
                                { text: u.distancia ? formatKm(u.distancia) : '—', style: 'td', alignment: 'right' },
                            ]),
                        ],
                    },
                    layout: this.tableLayout(),
                    margin: [0, 0, 0, 8],
                },
                ...(documents.length
                    ? [{ text: `Documentos del viaje: ${documents.join(' · ')}`, style: 'note', margin: [0, -2, 0, 8] }]
                    : []),
                this.sectionBar(`MERCANCÍAS · ${cp.numTotal || cp.mercancias.length} · Peso bruto ${formatNumber(cp.pesoBrutoTotal)} ${cp.unidadPeso === 'KGM' ? 'kg' : cp.unidadPeso}`),
                {
                    table: {
                        headerRows: 1,
                        widths: [56, '*', 52, 44, 62],
                        body: [
                            ['Clave SAT', 'Descripción', 'Cantidad', 'Unidad', 'Peso (kg)'].map((t) => ({ text: t, style: 'th' })),
                            ...cp.mercancias.map((m) => [
                                { text: m.clave, style: 'td' },
                                { text: m.descripcion, style: 'td' },
                                { text: formatNumber(m.cantidad), style: 'td', alignment: 'right' },
                                { text: m.claveUnidad, style: 'td' },
                                { text: formatNumber(m.pesoKg), style: 'td', alignment: 'right' },
                            ]),
                        ],
                    },
                    layout: this.tableLayout(),
                    margin: [0, 0, 0, 8],
                },
                {
                    columns: [
                        {
                            width: '*',
                            stack: [
                                this.sectionBar('AUTOTRANSPORTE'),
                                this.pairs([
                                    ['Unidad', shipping.truck?.name || '—'],
                                    ['Placa', cp.autotransporte.placa || '—'],
                                    ['Año modelo', cp.autotransporte.anio || '—'],
                                    ['Configuración', cp.autotransporte.config || '—'],
                                    ['Peso bruto vehicular', cp.autotransporte.pesoBrutoVehicular ? `${cp.autotransporte.pesoBrutoVehicular} t` : '—'],
                                    ['Permiso SCT', `${cp.autotransporte.permSct} · ${cp.autotransporte.numPermisoSct}`],
                                    ['Seguro resp. civil', `${cp.autotransporte.aseguradora || '—'} · Póliza ${cp.autotransporte.poliza || '—'}`],
                                ], 92),
                            ],
                        },
                        {
                            width: '*',
                            stack: [
                                this.sectionBar('OPERADOR'),
                                ...cp.figuras.map((f) => this.pairs([
                                    ['Nombre', { text: f.nombre, bold: true }],
                                    ['RFC', f.rfc],
                                    ['Licencia', f.licencia],
                                    ['Figura', f.tipo === '01' ? '01 - Operador' : f.tipo],
                                ], 70)),
                            ],
                        },
                    ],
                    columnGap: 10,
                    margin: [0, 0, 0, 10],
                },
                {
                    table: {
                        widths: [108, '*'],
                        body: [[
                                qr ? { image: qr, width: 108, alignment: 'center' } : { text: '' },
                                {
                                    stack: [
                                        this.seal('Sello digital del CFDI', cfdi.timbre.selloCFD || cfdi.sello),
                                        this.seal('Sello digital del SAT', cfdi.timbre.selloSAT),
                                        {
                                            columns: [
                                                { width: '*', stack: [this.meta('No. certificado emisor', cfdi.noCertificado), this.meta('No. certificado SAT', cfdi.timbre.noCertificadoSAT)] },
                                                { width: '*', stack: [this.meta('RFC proveedor de certificación', cfdi.timbre.rfcProvCertif), this.meta('Fecha de certificación', formatDateTime(cfdi.timbre.fechaTimbrado))] },
                                            ],
                                            margin: [0, 4, 0, 0],
                                        },
                                        { text: 'Este documento es una representación impresa de un CFDI de traslado con complemento Carta Porte', style: 'legal', margin: [0, 8, 0, 0] },
                                    ],
                                    margin: [8, 0, 0, 0],
                                },
                            ]],
                    },
                    layout: 'noBorders',
                    unbreakable: true,
                },
            ],
            styles: {
                issuerName: { fontSize: 11, bold: true, color: '#0f172a' },
                issuerMeta: { fontSize: 7.5, color: '#475569', margin: [0, 1, 0, 0] },
                boxTitle: { fontSize: 8.5, bold: true, color: this.brandText, fillColor: this.sectionBg, margin: [6, 4, 6, 4] },
                boxLabel: { fontSize: 6.5, color: '#64748b', margin: [6, 1, 2, 1] },
                boxValue: { fontSize: 6.5, color: '#334155', bold: true, margin: [2, 1, 6, 1] },
                bar: { fontSize: 8, bold: true, color: this.brandText },
                label: { fontSize: 7.5, color: '#64748b', fillColor: this.panelBg },
                value: { fontSize: 7.5, color: '#334155' },
                th: { fontSize: 7, bold: true, color: '#475569', fillColor: '#edf2f6' },
                td: { fontSize: 7.5, color: '#334155' },
                note: { fontSize: 7, color: '#64748b' },
                sealTitle: { fontSize: 6.5, bold: true, color: '#4a6278', fillColor: this.panelBg, margin: [4, 3, 4, 3] },
                sealBody: { fontSize: 5.5, color: '#334155', margin: [4, 3, 4, 3] },
                metaLabel: { fontSize: 6.5, color: '#64748b' },
                metaValue: { fontSize: 6.5, color: '#0f172a', bold: true },
                legal: { fontSize: 7, italics: true, alignment: 'center', color: '#94a3b8' },
                demoBanner: { fontSize: 8.5, bold: true, color: '#92400e', fillColor: '#fef3c7', alignment: 'center' },
            },
            defaultStyle: { fontSize: 8, color: '#0f172a' },
        };
        return new Promise((resolve, reject) => {
            try {
                const pdf = new pdfmake_1.default(this.fonts).createPdfKitDocument(doc);
                const chunks = [];
                pdf.on('data', (chunk) => chunks.push(chunk));
                pdf.on('end', () => resolve(Buffer.concat(chunks)));
                pdf.on('error', reject);
                pdf.end();
            }
            catch (error) {
                reject(error);
            }
        });
    }
    tripDocuments(shipping) {
        const orders = (shipping.stops ?? []).map((stop) => stop.sales_order?.folio).filter(Boolean);
        const transfers = (shipping.transfer_links ?? [])
            .map((link) => link.inventory_transfer?.folio)
            .filter(Boolean);
        return [...orders, ...transfers];
    }
    sectionBar(title) {
        return {
            table: { widths: ['*'], body: [[{ text: title, style: 'bar', margin: [6, 3, 6, 3] }]] },
            layout: { fillColor: () => this.sectionBg, hLineWidth: () => 0, vLineWidth: () => 0 },
            margin: [0, 0, 0, 4],
        };
    }
    box(title, rows) {
        return {
            table: {
                widths: [56, '*'],
                body: [
                    [{ text: title, style: 'boxTitle', colSpan: 2 }, {}],
                    ...rows.map(([label, value]) => [{ text: label, style: 'boxLabel' }, { text: value, style: 'boxValue' }]),
                ],
            },
            layout: {
                hLineWidth: (i, node) => (i === 0 || i === node.table.body.length ? 0.8 : 0),
                vLineWidth: (i, node) => (i === 0 || i === node.table.widths.length ? 0.8 : 0),
                hLineColor: () => this.borderColor,
                vLineColor: () => this.borderColor,
                paddingTop: () => 1,
                paddingBottom: () => 1,
            },
        };
    }
    pairs(rows, labelWidth = 110) {
        return {
            table: {
                widths: [labelWidth, '*'],
                body: rows.map(([label, value]) => [
                    { text: label, style: 'label' },
                    typeof value === 'string' ? { text: value || '—', style: 'value' } : { style: 'value', ...value },
                ]),
            },
            layout: this.tableLayout(),
            margin: [0, 0, 0, 6],
        };
    }
    seal(title, body) {
        return {
            table: {
                widths: ['*'],
                body: [[{ text: title, style: 'sealTitle' }], [{ text: wrapUnbreakable(body || '—'), style: 'sealBody' }]],
            },
            layout: this.tableLayout(),
            margin: [0, 0, 0, 4],
        };
    }
    meta(label, value) {
        return { text: [{ text: `${label}: `, style: 'metaLabel' }, { text: value || '—', style: 'metaValue' }], margin: [0, 1, 0, 0] };
    }
    tableLayout() {
        return {
            hLineWidth: () => 0.6,
            vLineWidth: () => 0.6,
            hLineColor: () => this.borderColor,
            vLineColor: () => this.borderColor,
            paddingLeft: () => 5,
            paddingRight: () => 5,
            paddingTop: () => 2,
            paddingBottom: () => 2,
        };
    }
    async getLogoImage(logoKey) {
        if (!logoKey)
            return null;
        try {
            const signedUrl = await this.s3Service.getSignedUrl(logoKey, 900);
            const response = await fetch(signedUrl);
            if (!response.ok)
                return null;
            const contentType = response.headers.get('content-type') || 'image/png';
            if (!/png|jpe?g/i.test(contentType))
                return null;
            const buffer = Buffer.from(await response.arrayBuffer());
            return `data:${contentType};base64,${buffer.toString('base64')}`;
        }
        catch (error) {
            this.logger.warn(`No se pudo cargar el logo: ${error instanceof Error ? error.message : error}`);
            return null;
        }
    }
};
exports.CartaPortePdfService = CartaPortePdfService;
exports.CartaPortePdfService = CartaPortePdfService = CartaPortePdfService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [carta_porte_service_1.CartaPorteService,
        s3_service_1.S3Service])
], CartaPortePdfService);
function attr(tag, name) {
    return new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1] ?? '';
}
function tags(xml, name) {
    return xml.match(new RegExp(`<(?:[\\w.-]+:)?${name}\\b[^>]*>`, 'g')) ?? [];
}
function blocks(xml, name) {
    return xml.match(new RegExp(`<(?:[\\w.-]+:)?${name}\\b[^>]*?(?:/>|>[\\s\\S]*?</(?:[\\w.-]+:)?${name}>)`, 'g')) ?? [];
}
function parseCartaPorte(xml) {
    const root = tags(xml, 'CartaPorte')[0] ?? '';
    const mercanciasTag = tags(xml, 'Mercancias')[0] ?? '';
    const auto = tags(xml, 'Autotransporte')[0] ?? '';
    const vehiculo = tags(xml, 'IdentificacionVehicular')[0] ?? '';
    const seguro = tags(xml, 'Seguros')[0] ?? '';
    return {
        idCcp: attr(root, 'IdCCP'),
        totalDistRec: attr(root, 'TotalDistRec'),
        ubicaciones: blocks(xml, 'Ubicacion').map((block) => {
            const head = tags(block, 'Ubicacion')[0] ?? block;
            const dom = tags(block, 'Domicilio')[0] ?? '';
            return {
                tipo: attr(head, 'TipoUbicacion'),
                id: attr(head, 'IDUbicacion'),
                rfc: attr(head, 'RFCRemitenteDestinatario'),
                nombre: unescape(attr(head, 'NombreRemitenteDestinatario')),
                fecha: attr(head, 'FechaHoraSalidaLlegada'),
                distancia: attr(head, 'DistanciaRecorrida'),
                domicilio: unescape([attr(dom, 'Calle'), attr(dom, 'NumeroExterior'), attr(dom, 'Colonia'), attr(dom, 'Municipio'), attr(dom, 'Estado'), attr(dom, 'Pais')]
                    .filter(Boolean)
                    .join(', ')),
                cp: attr(dom, 'CodigoPostal'),
            };
        }),
        pesoBrutoTotal: attr(mercanciasTag, 'PesoBrutoTotal'),
        unidadPeso: attr(mercanciasTag, 'UnidadPeso'),
        numTotal: attr(mercanciasTag, 'NumTotalMercancias'),
        mercancias: tags(xml, 'Mercancia').map((tag) => ({
            clave: attr(tag, 'BienesTransp'),
            descripcion: unescape(attr(tag, 'Descripcion')),
            cantidad: attr(tag, 'Cantidad'),
            claveUnidad: attr(tag, 'ClaveUnidad'),
            pesoKg: attr(tag, 'PesoEnKg'),
        })),
        autotransporte: {
            permSct: attr(auto, 'PermSCT'),
            numPermisoSct: unescape(attr(auto, 'NumPermisoSCT')),
            config: attr(vehiculo, 'ConfigVehicular'),
            pesoBrutoVehicular: attr(vehiculo, 'PesoBrutoVehicular'),
            placa: attr(vehiculo, 'PlacaVM'),
            anio: attr(vehiculo, 'AnioModeloVM'),
            aseguradora: unescape(attr(seguro, 'AseguraRespCivil')),
            poliza: unescape(attr(seguro, 'PolizaRespCivil')),
        },
        figuras: tags(xml, 'TiposFigura').map((tag) => ({
            tipo: attr(tag, 'TipoFigura'),
            rfc: attr(tag, 'RFCFigura'),
            licencia: attr(tag, 'NumLicencia'),
            nombre: unescape(attr(tag, 'NombreFigura')),
        })),
    };
}
function unescape(value) {
    return value.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}
function formatDateTime(value) {
    if (!value)
        return '—';
    const match = /^(\d{4})-(\d{2})-(\d{2})T?(\d{2}:\d{2})?/.exec(value);
    if (!match)
        return value;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const date = `${months[Number(match[2]) - 1]} ${Number(match[3])} ${match[1].slice(2)}`;
    return match[4] ? `${date} · ${match[4]}` : date;
}
function formatNumber(value) {
    const n = Number(value);
    if (!value || !Number.isFinite(n))
        return value || '—';
    return n.toLocaleString('es-MX', { maximumFractionDigits: 3 });
}
function formatKm(value) {
    const n = Number(value);
    return value && Number.isFinite(n) ? `${n.toLocaleString('es-MX', { maximumFractionDigits: 2 })} km` : '— km';
}
function wrapUnbreakable(value, size = 64) {
    return value.match(new RegExp(`.{1,${size}}`, 'g'))?.join(' ') ?? value;
}
//# sourceMappingURL=carta-porte-pdf.service.js.map