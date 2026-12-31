import { advanceCfdiFecha, AdvanceParty } from '../../electronic-invoicing/utils/advance-cfdi.util';
import { CfdiConcepto, ParsedCfdi } from '../../electronic-invoicing/utils/cfdi-xml.parser';
import type { CreditNoteLine } from '../../../entities/sales-orders/credit-note-request.entity';
import { CREDIT_NOTE_RELATION_TYPE, roundCreditMoney as money } from './credit-note.util';

const QTY = 0.0005;
const CENT = 0.009;
/** Regímenes a los que el SAT acepta el uso «Devoluciones, descuentos o bonificaciones». */
const G02_REGIMES = ['601', '603', '606', '612', '620', '621', '622', '623', '624', '625', '626'];

export interface InvoiceConceptTax {
  impuesto: string;
  tipoFactor: string;
  rate: number;
  base: number;
  importe: number;
}

/** Producto de la factura con lo que todavía se le puede acreditar. */
export interface CreditableConcept {
  index: number;
  order_folio: string;
  description: string;
  unit: string;
  unit_code: string;
  sat_clave: string;
  quantity: number;
  /** Importe menos descuento, sin impuestos. */
  net: number;
  taxes: InvoiceConceptTax[];
  remaining_quantity: number;
  remaining_base: number;
  remaining_tax: number;
}

export interface CreditNoteLineInput {
  concept: number;
  quantity: number;
  unit_price?: number | null;
}

export interface BuiltCreditNote {
  xml: string;
  subtotal: number;
  tax: number;
  total: number;
}

export function decodeXml(value: string): string {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&amp;/g, '&');
}

const xml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

const num = (value: string) => Number(value) || 0;

/** Productos de la factura menos lo que ya tienen otras notas. */
export function creditableConcepts(parsed: ParsedCfdi, previous: CreditNoteLine[]): CreditableConcept[] {
  return parsed.conceptos.map((concept: CfdiConcepto, index) => {
    const taxes = concept.traslados.map((tax) => ({
      impuesto: tax.impuesto,
      tipoFactor: tax.tipoFactor || 'Tasa',
      rate: num(tax.tasaOCuota),
      base: num(tax.base),
      importe: num(tax.importe),
    }));
    const net = money(num(concept.importe) - num(concept.descuento));
    const used = previous.filter((line) => line.concept === index);
    const sum = (pick: (line: CreditNoteLine) => number) => used.reduce((total, line) => total + pick(line), 0);
    return {
      index,
      order_folio: decodeXml(concept.noIdentificacion).trim(),
      description: decodeXml(concept.descripcion).trim(),
      unit: decodeXml(concept.unidad).trim(),
      unit_code: concept.claveUnidad,
      sat_clave: concept.claveProdServ,
      quantity: num(concept.cantidad),
      net,
      taxes,
      // Corregir el precio no regresa producto: solo baja el importe.
      remaining_quantity: Math.max(
        0,
        Number((num(concept.cantidad) - sum((line) => (line.unit_price == null ? line.quantity : 0))).toFixed(6)),
      ),
      remaining_base: money(Math.max(0, net - sum((line) => line.base))),
      remaining_tax: money(Math.max(0, taxes.reduce((total, tax) => total + tax.importe, 0) - sum((line) => line.tax))),
    };
  });
}

/** Precio que hoy tiene cada unidad, sin impuestos y ya con las notas anteriores. */
export function currentUnitPrice(concept: CreditableConcept): number {
  return concept.remaining_quantity > QTY ? concept.remaining_base / concept.remaining_quantity : 0;
}

function lineTaxes(concept: CreditableConcept, base: number): InvoiceConceptTax[] {
  return concept.taxes.map((tax) => {
    const taxBase = concept.net > 0 ? money((base * tax.base) / concept.net) : 0;
    return { ...tax, base: taxBase, importe: tax.tipoFactor === 'Exento' ? 0 : money(taxBase * tax.rate) };
  });
}

/** Importe de un renglón. Lanza un texto para el usuario si pasa de lo que queda en la factura. */
export function creditNoteLine(concept: CreditableConcept, input: CreditNoteLineInput): CreditNoteLine {
  const quantity = Number(Number(input.quantity).toFixed(3));
  if (!(quantity > 0)) throw new Error(`${concept.description}: indica la cantidad.`);
  if (quantity > concept.remaining_quantity + QTY) {
    throw new Error(
      `${concept.description}: solo quedan ${Number(concept.remaining_quantity.toFixed(3))} ${concept.unit} por acreditar en esta factura.`,
    );
  }
  const price = currentUnitPrice(concept);
  let unitPrice: number | null = null;
  let base: number;
  if (input.unit_price == null) {
    base = quantity >= concept.remaining_quantity - QTY ? concept.remaining_base : money(price * quantity);
  } else {
    unitPrice = Number(Number(input.unit_price).toFixed(4));
    if (!(unitPrice >= 0) || unitPrice >= price - 0.00005) {
      throw new Error(`${concept.description}: el precio correcto debe ser menor a ${price.toFixed(2)}.`);
    }
    base = money((price - unitPrice) * quantity);
  }
  base = Math.min(base, concept.remaining_base);
  if (base < 0.01) throw new Error(`${concept.description}: no queda importe por acreditar.`);
  const tax = money(lineTaxes(concept, base).reduce((sum, row) => sum + row.importe, 0));
  return {
    concept: concept.index,
    description: concept.description,
    unit: concept.unit,
    quantity,
    unit_price: unitPrice,
    base,
    tax,
    total: money(base + tax),
  };
}

export interface ReturnedProduct {
  /** Posición y datos del renglón de la orden, para encontrarlo en la factura. */
  position: number;
  names: string[];
  unit_price: number;
  ordered: number;
  /** Lo que no recibió el cliente. */
  quantity: number;
}

const plain = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

/** Busca en la factura cada producto devuelto: por nombre y precio, por nombre, o por posición. */
export function matchReturned(
  concepts: CreditableConcept[],
  invoicePrices: number[],
  products: ReturnedProduct[],
): { lines: CreditNoteLineInput[]; unmatched: number } {
  const taken = new Map<ReturnedProduct, CreditableConcept>();
  const free = () => concepts.filter((concept) => ![...taken.values()].includes(concept));
  const name = (concept: CreditableConcept, product: ReturnedProduct) =>
    product.names.some((value) => !!value && plain(value) === plain(concept.description));
  const price = (concept: CreditableConcept, product: ReturnedProduct) =>
    Math.abs((invoicePrices[concept.index] ?? 0) - product.unit_price) < 0.01;
  const amount = (concept: CreditableConcept, product: ReturnedProduct) =>
    Math.abs(concept.quantity - product.ordered) < QTY;
  const passes: Array<(concept: CreditableConcept, product: ReturnedProduct) => boolean> = [
    (concept, product) => name(concept, product) && price(concept, product) && amount(concept, product),
    (concept, product) => name(concept, product) && price(concept, product),
    name,
  ];
  if (concepts.length === products.length) {
    passes.push((concept, product) => concepts.indexOf(concept) === product.position && amount(concept, product));
  }
  for (const pass of passes) {
    for (const product of products) {
      if (taken.has(product)) continue;
      const found = free().find((concept) => pass(concept, product));
      if (found) taken.set(product, found);
    }
  }
  const lines: CreditNoteLineInput[] = [];
  let unmatched = 0;
  for (const product of products) {
    if (product.quantity <= QTY) continue;
    const concept = taken.get(product);
    const quantity = concept ? Math.min(product.quantity, concept.remaining_quantity) : 0;
    if (!concept || quantity <= QTY) unmatched += 1;
    else lines.push({ concept: concept.index, quantity });
  }
  return { lines, unmatched };
}

export interface CreditNoteCfdiInput {
  series?: string | null;
  folio: string;
  currency: string;
  exchangeRate?: number | null;
  relatedUuid: string;
  parsed: ParsedCfdi;
  concepts: CreditableConcept[];
  lines: CreditNoteLine[];
}

/** CFDI de egreso con los mismos productos e impuestos de la factura. */
export function buildCreditNoteCfdi(input: CreditNoteCfdiInput): BuiltCreditNote {
  const { parsed } = input;
  const party = (value: { rfc: string; nombre: string }, regimen: string, postalCode: string): AdvanceParty => ({
    rfc: decodeXml(value.rfc),
    nombre: decodeXml(value.nombre),
    regimen,
    postalCode,
  });
  const emisor = party(parsed.emisor, parsed.emisor.regimenFiscal, parsed.lugarExpedicion);
  const receptor = party(parsed.receptor, parsed.receptor.regimenFiscalReceptor, parsed.receptor.domicilioFiscalReceptor);
  const currency = input.currency.toUpperCase();
  const rate = Number(input.exchangeRate || 0);
  if (currency !== 'MXN' && !(rate > 0)) throw new Error('La nota en dólares necesita el tipo de cambio de la orden.');

  const taxRow = (tax: InvoiceConceptTax) =>
    `<cfdi:Traslado Base="${tax.base.toFixed(2)}" Impuesto="${tax.impuesto}" TipoFactor="${tax.tipoFactor}"${
      tax.tipoFactor === 'Exento' ? '' : ` TasaOCuota="${tax.rate.toFixed(6)}" Importe="${tax.importe.toFixed(2)}"`
    }/>`;
  const grouped = new Map<string, InvoiceConceptTax>();
  const conceptos = input.lines.map((line) => {
    const concept = input.concepts.find((item) => item.index === line.concept);
    if (!concept) throw new Error(`${line.description} ya no está en la factura.`);
    const taxes = lineTaxes(concept, line.base);
    for (const tax of taxes) {
      const key = `${tax.impuesto}|${tax.tipoFactor}|${tax.rate}`;
      const row = grouped.get(key);
      grouped.set(key, row ? { ...row, base: money(row.base + tax.base), importe: money(row.importe + tax.importe) } : { ...tax });
    }
    const unitPrice = line.base / line.quantity;
    const attrs = `ClaveProdServ="${xml(concept.sat_clave)}" Cantidad="${line.quantity.toFixed(6)}" ClaveUnidad="${xml(concept.unit_code)}"${
      concept.unit ? ` Unidad="${xml(concept.unit)}"` : ''
    } Descripcion="${xml(line.description)}" ValorUnitario="${unitPrice.toFixed(6)}" Importe="${line.base.toFixed(2)}" ObjetoImp="${taxes.length ? '02' : '01'}"`;
    return taxes.length
      ? `<cfdi:Concepto ${attrs}><cfdi:Impuestos><cfdi:Traslados>${taxes.map((tax) => taxRow(tax)).join('')}</cfdi:Traslados></cfdi:Impuestos></cfdi:Concepto>`
      : `<cfdi:Concepto ${attrs}/>`;
  });
  const rows = [...grouped.values()];
  const subtotal = money(input.lines.reduce((sum, line) => sum + line.base, 0));
  const tax = money(rows.reduce((sum, row) => sum + row.importe, 0));
  const total = money(subtotal + tax);
  const expected = money(input.lines.reduce((sum, line) => sum + line.total, 0));
  if (Math.abs(total - expected) > CENT) throw new Error('El importe de la nota cambió. Vuelve a capturarla.');
  const totalTaxes = rows.some((row) => row.tipoFactor !== 'Exento') ? ` TotalImpuestosTrasladados="${tax.toFixed(2)}"` : '';
  const impuestos = rows.length
    ? `<cfdi:Impuestos${totalTaxes}><cfdi:Traslados>${rows.map((row) => taxRow(row)).join('')}</cfdi:Traslados></cfdi:Impuestos>`
    : '';
  const uso = G02_REGIMES.includes(receptor.regimen) ? 'G02' : 'S01';
  // «Por definir» (99) no se acepta en una nota: la factura a crédito sale como condonación.
  const forma = parsed.formaPago && parsed.formaPago !== '99' ? parsed.formaPago : '15';
  const attrs = [
    'xmlns:cfdi="http://www.sat.gob.mx/cfd/4" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.sat.gob.mx/cfd/4 http://www.sat.gob.mx/sitio_internet/cfd/4/cfdv40.xsd" Version="4.0"',
    input.series ? `Serie="${xml(input.series)}"` : '',
    `Folio="${xml(input.folio)}" Fecha="${advanceCfdiFecha()}" SubTotal="${subtotal.toFixed(2)}" Moneda="${currency}"`,
    currency === 'MXN' ? '' : `TipoCambio="${rate.toFixed(6)}"`,
    `Total="${total.toFixed(2)}" TipoDeComprobante="E" Exportacion="01" MetodoPago="PUE" FormaPago="${forma}" LugarExpedicion="${xml(emisor.postalCode)}"`,
  ].filter(Boolean);
  return {
    xml: `<?xml version="1.0" encoding="UTF-8"?>
<cfdi:Comprobante ${attrs.join(' ')}>
  <cfdi:CfdiRelacionados TipoRelacion="${CREDIT_NOTE_RELATION_TYPE}"><cfdi:CfdiRelacionado UUID="${xml(input.relatedUuid)}"/></cfdi:CfdiRelacionados>
  <cfdi:Emisor Rfc="${xml(emisor.rfc)}" Nombre="${xml(emisor.nombre)}" RegimenFiscal="${xml(emisor.regimen)}"/>
  <cfdi:Receptor Rfc="${xml(receptor.rfc)}" Nombre="${xml(receptor.nombre)}" DomicilioFiscalReceptor="${xml(receptor.postalCode)}" RegimenFiscalReceptor="${xml(receptor.regimen)}" UsoCFDI="${uso}"/>
  <cfdi:Conceptos>${conceptos.join('')}</cfdi:Conceptos>${impuestos}
</cfdi:Comprobante>`,
    subtotal,
    tax,
    total,
  };
}
