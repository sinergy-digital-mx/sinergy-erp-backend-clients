import { Injectable, Logger } from '@nestjs/common';
import PdfPrinter from 'pdfmake';
import * as path from 'path';
import { S3Service } from '../../../common/services/s3.service';
import { Shipping } from '../../../entities/logistics/shipping.entity';
import { parseCfdiXmlForPdf } from '../../electronic-invoicing/utils/cfdi-xml.parser';
import { buildCfdiVerificationUrl, generateCfdiQrDataUrl } from '../../electronic-invoicing/utils/cfdi-qr.util';
import { labelRegimenFiscal, labelUsoCfdi } from '../../electronic-invoicing/utils/cfdi-catalog-labels';
import { CartaPorteService } from './carta-porte.service';

/** Datos del complemento Carta Porte 3.1 leídos del XML timbrado. */
interface CartaPorteDoc {
    idCcp: string;
    totalDistRec: string;
    ubicaciones: Array<{
        tipo: string;
        id: string;
        rfc: string;
        nombre: string;
        fecha: string;
        distancia: string;
        domicilio: string;
        cp: string;
    }>;
    pesoBrutoTotal: string;
    unidadPeso: string;
    numTotal: string;
    mercancias: Array<{ clave: string; descripcion: string; cantidad: string; claveUnidad: string; pesoKg: string }>;
    autotransporte: {
        permSct: string;
        numPermisoSct: string;
        config: string;
        pesoBrutoVehicular: string;
        placa: string;
        anio: string;
        aseguradora: string;
        poliza: string;
    };
    figuras: Array<{ tipo: string; rfc: string; licencia: string; nombre: string }>;
}

/**
 * Representación impresa de la carta porte: se arma desde el XML timbrado (lo que vio el SAT),
 * con el mismo formato que la factura (logo, emisor, QR, sellos).
 */
@Injectable()
export class CartaPortePdfService {
    private readonly logger = new Logger(CartaPortePdfService.name);
    private readonly brandText = '#3d5a73';
    private readonly sectionBg = '#e8f1f6';
    private readonly panelBg = '#f3f7fa';
    private readonly borderColor = '#d4e0ea';
    private readonly fonts = {
        Roboto: {
            normal: path.join(process.cwd(), 'src/_public/fonts/Roboto-Regular.ttf'),
            bold: path.join(process.cwd(), 'src/_public/fonts/Roboto-Bold.ttf'),
            italics: path.join(process.cwd(), 'src/_public/fonts/Roboto-Italic.ttf'),
            bolditalics: path.join(process.cwd(), 'src/_public/fonts/Roboto-BoldItalic.ttf'),
        },
    };
    constructor(
        private readonly cartaPorte: CartaPorteService,
        private readonly s3Service: S3Service,
    ) {}

    async generate(id: string, tenantId: string): Promise<{ buffer: Buffer; filename: string }> {
        const shipping = await this.cartaPorte.loadForPdf(id, tenantId);
        const buffer = await this.render(shipping);
        const folio = shipping.folio || shipping.carta_porte_uuid?.slice(0, 8) || shipping.id.slice(0, 8);
        return { buffer, filename: `carta-porte-${folio}.pdf` };
    }

    private async render(shipping: Shipping): Promise<Buffer> {
        const xml = shipping.carta_porte_xml || '';
        const cfdi = parseCfdiXmlForPdf(xml);
        const cp = parseCartaPorte(xml);
        const branch = shipping.origin_billing_branch;
        const fiscal = branch?.fiscal_configuration;
        const logo = await this.getLogoImage(fiscal?.logo);
        const isDemo = shipping.carta_porte_environment === 'demo';
        const qr = cfdi.timbre.uuid ? await generateCfdiQrDataUrl(buildCfdiVerificationUrl(cfdi)) : null;
        const emisorAddress = [branch?.address, branch?.city, branch?.state, branch?.postal_code ? `C.P. ${branch.postal_code}` : '']
            .filter(Boolean)
            .join(', ');
        const documents = this.tripDocuments(shipping);

        const doc: any = {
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
                                    { text: `Régimen fiscal: ${labelRegimenFiscal(cfdi.emisor.regimenFiscal)}`, style: 'issuerMeta' },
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
                    ['Régimen fiscal', labelRegimenFiscal(cfdi.receptor.regimenFiscalReceptor)],
                    ['Uso CFDI', labelUsoCfdi(cfdi.receptor.usoCfdi)],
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
                const pdf = new PdfPrinter(this.fonts).createPdfKitDocument(doc);
                const chunks: Buffer[] = [];
                pdf.on('data', (chunk: Buffer) => chunks.push(chunk));
                pdf.on('end', () => resolve(Buffer.concat(chunks)));
                pdf.on('error', reject);
                pdf.end();
            } catch (error) {
                reject(error);
            }
        });
    }

    /** Folios de órdenes y transferencias del viaje (para ubicar la mercancía). */
    private tripDocuments(shipping: Shipping): string[] {
        const orders = (shipping.stops ?? []).map((stop) => stop.sales_order?.folio).filter(Boolean) as string[];
        const transfers = ((shipping as any).transfer_links ?? [])
            .map((link: any) => link.inventory_transfer?.folio)
            .filter(Boolean) as string[];
        return [...orders, ...transfers];
    }

    private sectionBar(title: string) {
        return {
            table: { widths: ['*'], body: [[{ text: title, style: 'bar', margin: [6, 3, 6, 3] }]] },
            layout: { fillColor: () => this.sectionBg, hLineWidth: () => 0, vLineWidth: () => 0 },
            margin: [0, 0, 0, 4],
        };
    }

    private box(title: string, rows: Array<[string, string]>) {
        return {
            table: {
                widths: [56, '*'],
                body: [
                    [{ text: title, style: 'boxTitle', colSpan: 2 }, {}],
                    ...rows.map(([label, value]) => [{ text: label, style: 'boxLabel' }, { text: value, style: 'boxValue' }]),
                ],
            },
            layout: {
                hLineWidth: (i: number, node: any) => (i === 0 || i === node.table.body.length ? 0.8 : 0),
                vLineWidth: (i: number, node: any) => (i === 0 || i === node.table.widths.length ? 0.8 : 0),
                hLineColor: () => this.borderColor,
                vLineColor: () => this.borderColor,
                paddingTop: () => 1,
                paddingBottom: () => 1,
            },
        };
    }

    private pairs(rows: Array<[string, any]>, labelWidth = 110) {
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

    private seal(title: string, body: string) {
        return {
            table: {
                widths: ['*'],
                body: [[{ text: title, style: 'sealTitle' }], [{ text: wrapUnbreakable(body || '—'), style: 'sealBody' }]],
            },
            layout: this.tableLayout(),
            margin: [0, 0, 0, 4],
        };
    }

    private meta(label: string, value?: string | null) {
        return { text: [{ text: `${label}: `, style: 'metaLabel' }, { text: value || '—', style: 'metaValue' }], margin: [0, 1, 0, 0] };
    }

    private tableLayout() {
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

    private async getLogoImage(logoKey: string | null | undefined): Promise<string | null> {
        if (!logoKey) return null;
        try {
            const signedUrl = await this.s3Service.getSignedUrl(logoKey, 900);
            const response = await fetch(signedUrl);
            if (!response.ok) return null;
            const contentType = response.headers.get('content-type') || 'image/png';
            // pdfmake solo dibuja PNG y JPEG.
            if (!/png|jpe?g/i.test(contentType)) return null;
            const buffer = Buffer.from(await response.arrayBuffer());
            return `data:${contentType};base64,${buffer.toString('base64')}`;
        } catch (error) {
            this.logger.warn(`No se pudo cargar el logo: ${error instanceof Error ? error.message : error}`);
            return null;
        }
    }
}

function attr(tag: string, name: string): string {
    return new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1] ?? '';
}

function tags(xml: string, name: string): string[] {
    return xml.match(new RegExp(`<(?:[\\w.-]+:)?${name}\\b[^>]*>`, 'g')) ?? [];
}

function blocks(xml: string, name: string): string[] {
    return xml.match(new RegExp(`<(?:[\\w.-]+:)?${name}\\b[^>]*?(?:/>|>[\\s\\S]*?</(?:[\\w.-]+:)?${name}>)`, 'g')) ?? [];
}

function parseCartaPorte(xml: string): CartaPorteDoc {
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
                domicilio: unescape(
                    [attr(dom, 'Calle'), attr(dom, 'NumeroExterior'), attr(dom, 'Colonia'), attr(dom, 'Municipio'), attr(dom, 'Estado'), attr(dom, 'Pais')]
                        .filter(Boolean)
                        .join(', '),
                ),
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

function unescape(value: string): string {
    return value.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

/** Fecha del XML (hora local, sin zona) → `Dec 19 26 · 08:00`. */
function formatDateTime(value: string | null | undefined): string {
    if (!value) return '—';
    const match = /^(\d{4})-(\d{2})-(\d{2})T?(\d{2}:\d{2})?/.exec(value);
    if (!match) return value;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const date = `${months[Number(match[2]) - 1]} ${Number(match[3])} ${match[1].slice(2)}`;
    return match[4] ? `${date} · ${match[4]}` : date;
}

function formatNumber(value: string | null | undefined): string {
    const n = Number(value);
    if (!value || !Number.isFinite(n)) return value || '—';
    return n.toLocaleString('es-MX', { maximumFractionDigits: 3 });
}

function formatKm(value: string | null | undefined): string {
    const n = Number(value);
    return value && Number.isFinite(n) ? `${n.toLocaleString('es-MX', { maximumFractionDigits: 2 })} km` : '— km';
}

/** pdfmake solo corta texto en espacios: parte los sellos en grupos. */
function wrapUnbreakable(value: string, size = 64): string {
    return value.match(new RegExp(`.{1,${size}}`, 'g'))?.join(' ') ?? value;
}

