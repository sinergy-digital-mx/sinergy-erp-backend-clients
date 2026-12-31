import { amountInWords } from '../../../common/utils/amount-in-words.util';
import { SalesOrder } from '../../../entities/sales-orders/sales-order.entity';
import { labelRegimenFiscal } from '../../electronic-invoicing/utils/cfdi-catalog-labels';
import { lineConceptName } from '../../sales-orders/utils/sales-order-line-name.util';
import { resolveClaveUnidad } from '../../self-invoice/utils/self-invoice-cfdi-xml.util';
import { FormatOptions } from '../document-format.catalog';

export interface RemissionFormatInput {
  order: SalesOrder;
  folio: string;
  logo: string | null;
  /** Días de crédito del cliente; 0 = vence el mismo día. */
  creditDays: number;
  options: FormatOptions;
}

const COPIES = ['ORIGINAL', 'COPIA CLIENTE', 'COPIA ARCHIVO'];
const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const PAGE_WIDTH = 552;

const money = (value: unknown) =>
  `$${(Number(value) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function day(value: Date | string | null | undefined, plusDays = 0): string {
  const text = value instanceof Date ? value.toISOString() : String(value ?? '');
  const [year, month, date] = (text || new Date().toISOString()).slice(0, 10).split('-').map(Number);
  const result = new Date(Date.UTC(year, month - 1, date + plusDays));
  return `${String(result.getUTCDate()).padStart(2, '0')}/${MONTHS[result.getUTCMonth()]}/${result.getUTCFullYear()}`;
}

const joined = (...parts: Array<string | null | undefined>) =>
  parts.map((part) => part?.trim()).filter(Boolean).join(', ');

/** Nota de remisión con encabezado a color, claves del SAT, pagaré y copias. */
export function buildRemissionPromissory(input: RemissionFormatInput): Record<string, unknown> {
  const { order, folio, logo, options } = input;
  const copies = COPIES.slice(0, Number(options.copies) || 1);
  return {
    pageSize: 'LETTER',
    pageMargins: [30, 26, 30, 30],
    defaultStyle: { fontSize: 8, color: '#111827' },
    background: () =>
      logo && options.watermark ? { image: logo, width: 230, opacity: 0.1, absolutePosition: { x: 191, y: 225 } } : null,
    footer: (page: number, pages: number) => ({
      text: `${folio} · Orden ${order.folio} · Hoja ${page} de ${pages}`,
      alignment: 'center',
      fontSize: 6.5,
      color: '#6b7280',
      margin: [0, 8, 0, 0],
    }),
    content: copies.map((label, index) => ({
      stack: sheet(input, label),
      ...(index ? { pageBreak: 'before' } : {}),
    })),
  };
}

function sheet(input: RemissionFormatInput, copy: string): unknown[] {
  const { order, options } = input;
  const color = String(options.color);
  const rows = (order.line_items ?? []).reduce((sum, line) => sum + (line.notes?.trim() ? 2 : 1), 0);
  // Con pocos productos los totales y el pagaré quedan abajo de la hoja.
  const gap = Math.max(10, 330 - rows * 17);
  return [
    header(input, color),
    rule(color, 4),
    party(order, color),
    products(order, color),
    { text: '', margin: [0, gap, 0, 0] },
    { unbreakable: true, stack: [rule(color, 0), totals(order, options, color), closing(order, copy), ...promissory(input, color)] },
  ];
}

const rule = (color: string, top: number) => ({
  canvas: [{ type: 'line', x1: 0, y1: 0, x2: PAGE_WIDTH, y2: 0, lineWidth: 1.2, lineColor: color }],
  margin: [0, top, 0, 4],
});

const band = (text: string, color: string, extra: Record<string, unknown> = {}) => ({
  text,
  bold: true,
  color: '#ffffff',
  fillColor: color,
  alignment: 'center',
  ...extra,
});

function header({ order, folio, logo, options }: RemissionFormatInput, color: string) {
  const fiscal = order.fiscal_configuration;
  const branch = order.billing_branch ?? order.warehouse?.billing_branch ?? null;
  const street = branch?.address?.trim() ?? '';
  // Muchas sucursales ya traen ciudad, estado y CP dentro de la dirección.
  const missing = (part?: string | null) => (part && !street.toLowerCase().includes(part.trim().toLowerCase()) ? part : null);
  const postal = missing(branch?.postal_code);
  const address = joined(street.replace(/[\s,.]+$/, ''), missing(branch?.city), missing(branch?.state), postal ? `C.P. ${postal}` : null);
  const contact = String(options.contact || branch?.phone || '').split('\n').map((line) => line.trim()).filter(Boolean);
  // El número va al final: la serie puede traer guiones («OSV-VTI-000035»).
  const cut = folio.lastIndexOf('-');
  const [series, number] = cut < 0 ? [folio, ''] : [folio.slice(0, cut), folio.slice(cut + 1)];
  return {
    columns: [
      {
        width: 120,
        table: {
          widths: ['*'],
          body: [
            [band('FOLIO', color)],
            [{ text: number ? `${series}  ${number}` : folio, bold: true, fontSize: 13, alignment: 'center' }],
            [band('FECHA', color)],
            [{ text: day(order.expected_delivery_date ?? order.created_at), bold: true, fontSize: 9, alignment: 'center' }],
          ],
        },
        layout: 'noBorders',
      },
      {
        width: '*',
        alignment: 'center',
        color,
        margin: [6, 0, 6, 0],
        stack: [
          { text: 'NOTA DE REMISIÓN', bold: true, fontSize: 19 },
          { text: fiscal?.razon_social ?? '', bold: true, fontSize: 11 },
          { text: `RFC: ${fiscal?.rfc ?? ''}`, bold: true },
          ...(address ? [{ text: `Lugar de expedición: ${address}`, fontSize: 7 }] : []),
          ...contact.map((text) => ({ text, bold: true, fontSize: 7.5 })),
        ],
      },
      logo ? { width: 90, image: logo, fit: [90, 74], alignment: 'right' } : { width: 90, text: '' },
    ],
  };
}

function customerData(order: SalesOrder) {
  const customer = order.customer;
  const person = [customer?.name, customer?.lastname].filter(Boolean).join(' ').trim();
  const name = customer?.fiscal_razon_social?.trim() || customer?.company_name?.trim() || person || 'Cliente';
  const road = customer?.fiscal_street?.trim() ?? '';
  const exterior = customer?.fiscal_exterior_number?.trim();
  const street = [road, exterior && !road.split(/\s+/).includes(exterior) ? exterior : null, customer?.fiscal_interior_number]
    .filter(Boolean)
    .join(' ');
  return {
    name,
    branch: person && person !== name ? person : null,
    rfc: customer?.fiscal_rfc?.trim().toUpperCase() || null,
    address:
      joined(
        street,
        customer?.fiscal_colonia,
        customer?.fiscal_municipio || customer?.fiscal_city,
        customer?.fiscal_state,
        customer?.fiscal_postal_code ? `C.P. ${customer.fiscal_postal_code}` : null,
      ) || customer?.fiscal_address?.trim() || '',
  };
}

function party(order: SalesOrder, color: string) {
  const customer = customerData(order);
  return {
    columns: [
      {
        width: '*',
        stack: [
          { text: customer.name, bold: true, fontSize: 10 },
          ...(customer.branch ? [{ text: customer.branch, bold: true }] : []),
          { text: customer.address, fontSize: 7.5 },
        ],
      },
      customer.rfc
        ? { width: 150, table: { widths: ['*'], body: [[band(`RFC. ${customer.rfc}`, color, { fontSize: 9 })]] }, layout: 'noBorders' }
        : { width: 150, text: '' },
    ],
    margin: [0, 0, 0, 10],
  };
}

function products(order: SalesOrder, color: string) {
  const head = ['Cantidad', 'Unidad', 'Descripción', 'Datos SAT', 'P. Unitario', 'IVA', 'IEPS', 'Importe'].map((text) =>
    band(text, color, { fontSize: 7, margin: [0, 3, 0, 3] }),
  );
  const amount = (value: number, extra = {}) => ({ text: value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), alignment: 'right', ...extra });
  const body: unknown[][] = [head];
  for (const line of order.line_items ?? []) {
    const quantity = Number(line.quantity) || 0;
    const price = Number(line.unit_price) || 0;
    const unit = line.product_uom?.uom?.name ?? '';
    const net = quantity * price * (1 - (Number(line.discount_percentage) || 0) / 100);
    // Sobre el importe, no por unidad: así la suma cuadra con el IVA de la orden.
    const tax = (percentage: unknown, perUnit: unknown) =>
      Number(percentage) ? (net * Number(percentage)) / 100 : (Number(perUnit) || 0) * quantity;
    body.push([
      { text: quantity.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }), alignment: 'right' },
      { text: unit.toUpperCase(), fontSize: 7 },
      {
        stack: [
          { text: lineConceptName(line, 'Producto'), bold: true },
          ...(line.notes?.trim() ? [{ text: line.notes.trim(), fontSize: 7 }] : []),
        ],
      },
      { text: [resolveClaveUnidad(unit), line.product?.sat_clave].filter(Boolean).join('-'), fontSize: 6.5 },
      amount(price, { bold: true }),
      amount(tax(line.iva_percentage, line.iva_unit), { fontSize: 7 }),
      amount(tax(line.ieps_percentage, line.ieps_unit), { fontSize: 7 }),
      amount(net, { bold: true }),
    ]);
  }
  return {
    table: { headerRows: 1, dontBreakRows: true, widths: [46, 46, '*', 66, 54, 38, 38, 60], body },
    layout: {
      hLineWidth: (index: number) => (index > 1 ? 0.4 : 0),
      vLineWidth: () => 0,
      hLineColor: () => '#d1d5db',
      paddingTop: () => 2,
      paddingBottom: () => 2,
    },
  };
}

function totals(order: SalesOrder, options: FormatOptions, color: string) {
  const discount = (Number(order.discount_total) || 0) + (Number(order.global_discount_amount) || 0);
  const row = (label: string, value: unknown) => [{ text: label, bold: true, fontSize: 7.5 }, { text: money(value), alignment: 'right' }];
  const currency = order.currency === 'USD' ? 'USD' : 'MXN';
  return {
    columns: [
      {
        width: '*',
        alignment: 'center',
        stack: [
          ...(options.slogan ? [{ text: String(options.slogan), bold: true, italics: true, fontSize: 16, color }] : []),
          ...(options.thanks ? [{ text: String(options.thanks), bold: true, italics: true, fontSize: 11, color, margin: [0, 2, 0, 4] }] : []),
          { text: `Son: ${amountInWords(Number(order.total) || 0, currency).toUpperCase()}`, bold: true },
        ],
      },
      {
        width: 185,
        table: {
          widths: ['*', 90],
          body: [
            row('SUBTOTAL', order.subtotal),
            ...(discount > 0 ? [row('DESCUENTO', discount)] : []),
            row('I.V.A.', order.iva_total),
            row('I.E.P.S.', order.ieps_total),
            [
              band(currency === 'USD' ? 'TOTAL USD' : 'TOTAL', color, { fontSize: 13, alignment: 'left' }),
              band(money(order.total), color, { fontSize: 13, alignment: 'right' }),
            ],
          ],
        },
        layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingTop: () => 1, paddingBottom: () => 1 },
      },
    ],
    margin: [0, 2, 0, 6],
  };
}

function closing(order: SalesOrder, copy: string) {
  const regimen = labelRegimenFiscal(order.fiscal_configuration?.fiscal_regime ?? '');
  const creator = [order.creator?.first_name, order.creator?.last_name].filter(Boolean).join(' ');
  return {
    stack: [
      { text: [regimen ? `Régimen fiscal: ${regimen}. ` : '', 'Este documento no es un comprobante fiscal (CFDI).'], fontSize: 6.5, alignment: 'center', color: '#4b5563' },
      ...(order.notes?.trim() ? [{ text: ['Notas: ', order.notes.trim()], fontSize: 7.5, margin: [0, 4, 0, 0] }] : []),
      {
        columns: [
          { width: '*', text: copy, fontSize: 20, alignment: 'center' },
          {
            width: 'auto',
            text: [creator, `Partidas: ${(order.line_items ?? []).length}`].filter(Boolean).join('   '),
            fontSize: 7,
            margin: [0, 14, 0, 0],
          },
        ],
        margin: [0, 6, 0, 6],
      },
    ],
  };
}

/** Pagaré para firmar. Una venta pagada no lo lleva. */
function promissory({ order, folio, creditDays, options }: RemissionFormatInput, color: string): unknown[] {
  if (!options.promissory || order.payment_status === 'Pagado') return [];
  const branch = order.billing_branch ?? order.warehouse?.billing_branch ?? null;
  const city = String(options.promissory_city || '') || joined(branch?.city, branch?.state) || 'esta ciudad';
  const customer = customerData(order);
  const issued = order.expected_delivery_date ?? order.created_at;
  const rate = Number(options.interest_rate) || 0;
  const currency = order.currency === 'USD' ? 'USD' : 'MXN';
  const bold = (text: string) => ({ text, bold: true });
  const signature = (text: string) => ({
    stack: [
      { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 110, y2: 0, lineWidth: 0.8, lineColor: color }], alignment: 'center' },
      { text, alignment: 'center', color, margin: [0, 2, 0, 0] },
    ],
  });
  return [
    {
      table: {
        widths: [118, '*'],
        body: [
          [
            {
              fillColor: '#f5f3ee',
              color,
              stack: [
                { text: [`${city} a `, bold(day(issued))] },
                { text: customer.name, bold: true, margin: [0, 5, 0, 0] },
                { text: customer.rfc ?? '' },
                { text: customer.address, fontSize: 7 },
              ],
            },
            {
              stack: [
                {
                  color,
                  fontSize: 7.5,
                  text: [
                    `Por este PAGARÉ debo(emos) y pagaré(mos) incondicionalmente en ${city} a la orden de `,
                    bold(order.fiscal_configuration?.razon_social ?? ''),
                    ' el día ',
                    bold(day(issued, creditDays)),
                    ' la cantidad de ',
                    bold(`${money(order.total)} (${amountInWords(Number(order.total) || 0, currency).toUpperCase()})`),
                    ', valor de las mercancías detalladas que he(mos) recibido a mi (nuestra) entera satisfacción en la presente nota de remisión con folio ',
                    bold(folio),
                    '.',
                    ...(rate ? [' En caso de mora se cargará un interés del ', bold(`${rate}%`), ' mensual a partir de la fecha de vencimiento.'] : []),
                  ],
                },
                { columns: [signature('SELLO'), signature('FIRMA')], margin: [0, 30, 0, 0] },
              ],
            },
          ],
        ],
      },
      layout: {
        hLineWidth: () => 1.2,
        vLineWidth: (index: number) => (index === 1 ? 0 : 1.2),
        hLineColor: () => color,
        vLineColor: () => color,
        paddingTop: () => 6,
        paddingBottom: () => 6,
        paddingLeft: () => 8,
        paddingRight: () => 8,
      },
    },
  ];
}
