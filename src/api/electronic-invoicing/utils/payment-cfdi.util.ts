import { formatCfdiFecha } from '../../self-invoice/utils/self-invoice-cfdi-xml.util';
import { ParsedCfdi } from './cfdi-xml.parser';

const BUSINESS_TIME_ZONE = 'America/Tijuana';

export interface PaymentComplementParty {
  rfc: string;
  nombre: string;
  regimen: string;
  postalCode: string;
}

export interface PaymentComplementTax {
  impuesto: '002' | '003';
  tipoFactor: 'Tasa' | 'Exento';
  tasaOCuota: string;
  base: number;
  importe: number;
}

export interface PaymentComplementPayment {
  amount: number;
  paymentDate: string;
  formaPago: string;
  reference?: string | null;
}

export interface PaymentComplementInput {
  series?: string | null;
  folio: string;
  fecha: string;
  lugarExpedicion: string;
  emisor: {
    rfc: string;
    nombre: string;
    regimen: string;
  };
  receptor: PaymentComplementParty;
  related: {
    uuid: string;
    serie?: string | null;
    folio?: string | null;
    moneda: string;
    total: number;
    fecha: string;
  };
  taxes: PaymentComplementTax[];
  objetoImp: '01' | '02';
  payments: PaymentComplementPayment[];
}

export interface BuiltPaymentComplement {
  xml: string;
  amount: number;
}

interface PaymentSlice extends PaymentComplementPayment {
  paidCents: number;
  saldoAntCents: number;
}

interface TaxSlice {
  tax: PaymentComplementTax;
  baseCents: number;
  importeCents: number;
}

export function buildPaymentComplementXml(input: PaymentComplementInput): BuiltPaymentComplement {
  if (input.related.moneda !== 'MXN') {
    throw new Error('El CEP automático solo cubre facturas en MXN.');
  }
  const invoiceCents = cents(input.related.total);
  if (invoiceCents <= 0) {
    throw new Error('La factura no tiene importe que cobrar.');
  }

  const slices = allocatePayments(input.payments, invoiceCents);
  const taxPlan = planTaxes(input.taxes, slices, invoiceCents);
  const pagosXml = slices
    .map((slice, index) => pagoXml(input, slice, index + 1, taxPlan[index] ?? []))
    .join('');
  const xml = complementXml(input, totalesAttrs(slices, taxPlan), pagosXml);

  return { xml, amount: invoiceCents / 100 };
}

type ComplementHeader = Pick<
  PaymentComplementInput,
  'series' | 'folio' | 'fecha' | 'lugarExpedicion' | 'emisor' | 'receptor'
>;

/** Sobre del CFDI tipo P: igual para una factura o para varias. */
function complementXml(input: ComplementHeader, totales: string, pagosXml: string): string {
  const series = input.series?.trim();
  const serieAttr = series ? ` Serie="${escapeXml(series)}"` : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" xmlns:pago20="http://www.sat.gob.mx/Pagos20" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.sat.gob.mx/cfd/4 http://www.sat.gob.mx/sitio_internet/cfd/4/cfdv40.xsd http://www.sat.gob.mx/Pagos20 http://www.sat.gob.mx/sitio_internet/cfd/Pagos/Pagos20.xsd" Version="4.0"${serieAttr} Folio="${escapeXml(input.folio)}" Fecha="${escapeXml(input.fecha)}" SubTotal="0" Total="0" Moneda="XXX" TipoDeComprobante="P" Exportacion="01" LugarExpedicion="${escapeXml(input.lugarExpedicion)}">
  <cfdi:Emisor Rfc="${escapeXml(input.emisor.rfc)}" Nombre="${escapeXml(input.emisor.nombre)}" RegimenFiscal="${escapeXml(input.emisor.regimen)}"/>
  <cfdi:Receptor Rfc="${escapeXml(input.receptor.rfc)}" Nombre="${escapeXml(input.receptor.nombre)}" DomicilioFiscalReceptor="${escapeXml(input.receptor.postalCode)}" RegimenFiscalReceptor="${escapeXml(input.receptor.regimen)}" UsoCFDI="CP01"/>
  <cfdi:Conceptos>
    <cfdi:Concepto ClaveProdServ="84111506" Cantidad="1" ClaveUnidad="ACT" Descripcion="Pago" ValorUnitario="0" Importe="0" ObjetoImp="01"/>
  </cfdi:Conceptos>
  <cfdi:Complemento>
    <pago20:Pagos Version="2.0">
      <pago20:Totales ${totales}/>${pagosXml}
    </pago20:Pagos>
  </cfdi:Complemento>
</cfdi:Comprobante>`;
}

/** Factura abonada dentro de un pago. */
export interface PaidDocument {
  uuid: string;
  serie?: string | null;
  folio?: string | null;
  moneda: 'MXN' | 'USD';
  total: number;
  fecha: string;
  parcialidad: number;
  /** En la moneda de la factura. */
  saldoAnterior: number;
  pagado: number;
  /** Lo mismo que `pagado`, en la moneda del pago. */
  pagadoEnMonedaPago: number;
  taxes: PaymentComplementTax[];
  objetoImp: '01' | '02';
}

export interface DocumentsPayment {
  paymentDate: string;
  formaPago: string;
  reference?: string | null;
  currency: 'MXN' | 'USD';
  /** Pesos por dólar; solo si el pago es en dólares. */
  exchangeRate?: number | null;
  documents: PaidDocument[];
}

/**
 * CEP de uno o varios pagos, cada uno a una o varias facturas, completas o en parcialidades.
 * La factura y el pago pueden estar en monedas distintas (EquivalenciaDR).
 */
export function buildPaymentsComplementXml(
  input: ComplementHeader & { payments: DocumentsPayment[] },
): { xml: string; amountMxn: number } {
  if (!input.payments.length || input.payments.some((payment) => !payment.documents.length)) {
    throw new Error('No hay facturas pagadas para armar el CEP.');
  }
  const buckets = new Map<string, { base: number; importe: number }>();
  let amountMxn = 0;

  const pagos = input.payments.map((payment) => {
    const usd = payment.currency === 'USD';
    const rate = usd ? Number(payment.exchangeRate) : 1;
    if (!(rate > 0)) {
      throw new Error('El pago en dólares necesita tipo de cambio.');
    }
    const taxesP = new Map<string, { tax: PaymentComplementTax; base: number; importe: number }>();
    let sameCurrency = true;

    const doctos = payment.documents.map((doc) => {
      const paidCents = cents(doc.pagado);
      const previousCents = cents(doc.saldoAnterior);
      if (paidCents <= 0 || paidCents > previousCents) {
        throw new Error(`El pago de la factura ${doc.folio || doc.uuid} no cabe en su saldo.`);
      }
      const same = doc.moneda === payment.currency;
      sameCurrency = sameCurrency && same;
      const equivalencia = same ? '1' : (doc.pagado / doc.pagadoEnMonedaPago).toFixed(10);
      const taxes = doc.objetoImp === '02' ? documentTaxes(doc, paidCents) : [];
      for (const row of taxes) {
        const key = `${row.tax.impuesto}|${row.tax.tipoFactor}|${normalizeRate(row.tax.tasaOCuota)}`;
        const current = taxesP.get(key) ?? { tax: row.tax, base: 0, importe: 0 };
        current.base += row.baseCents / 100 / Number(equivalencia);
        current.importe += row.importeCents / 100 / Number(equivalencia);
        taxesP.set(key, current);
      }
      return `
        <pago20:DoctoRelacionado IdDocumento="${escapeXml(doc.uuid)}"${optionalAttr('Serie', doc.serie)}${optionalAttr('Folio', doc.folio)} MonedaDR="${doc.moneda}" EquivalenciaDR="${equivalencia}" NumParcialidad="${doc.parcialidad}" ImpSaldoAnt="${money(previousCents)}" ImpPagado="${money(paidCents)}" ImpSaldoInsoluto="${money(previousCents - paidCents)}" ObjetoImpDR="${doc.objetoImp}">${impuestosXml(taxes)}
        </pago20:DoctoRelacionado>`;
    });

    const decimals = sameCurrency ? 2 : 6;
    const montoCents = payment.documents.reduce(
      (sum, doc) => sum + cents(doc.moneda === payment.currency ? doc.pagado : doc.pagadoEnMonedaPago),
      0,
    );
    amountMxn += (montoCents / 100) * rate;

    const rowsP = [...taxesP.values()].map((row) => {
      const base = row.base.toFixed(decimals);
      const importe = row.importe.toFixed(decimals);
      if (row.tax.impuesto === '002') {
        const key = row.tax.tipoFactor === 'Exento' ? 'Exento' : ivaBucket(row.tax.tasaOCuota);
        if (!key) {
          throw new Error('La factura tiene una tasa de IVA que el CEP no puede agrupar.');
        }
        const bucket = buckets.get(key) ?? { base: 0, importe: 0 };
        bucket.base += Number(base) * rate;
        bucket.importe += Number(importe) * rate;
        buckets.set(key, bucket);
      }
      const head = ` BaseP="${base}" ImpuestoP="${row.tax.impuesto}" TipoFactorP="${row.tax.tipoFactor}"`;
      const tail =
        row.tax.tipoFactor === 'Exento'
          ? ''
          : ` TasaOCuotaP="${normalizeRate(row.tax.tasaOCuota)}" ImporteP="${importe}"`;
      return `
            <pago20:TrasladoP${head}${tail}/>`;
    });
    const impuestosP = rowsP.length
      ? `
        <pago20:ImpuestosP>
          <pago20:TrasladosP>${rowsP.join('')}
          </pago20:TrasladosP>
        </pago20:ImpuestosP>`
      : '';
    // La fecha del pago no puede ser anterior a ninguna de sus facturas.
    const newest = payment.documents.reduce((max, doc) => (doc.fecha > max ? doc.fecha : max), '');
    const fechaPago = resolveFechaPago(payment.paymentDate, newest, input.fecha);
    const tipoCambio = usd ? String(Number(rate.toFixed(6))) : '1';
    return `
      <pago20:Pago FechaPago="${escapeXml(fechaPago)}" FormaDePagoP="${escapeXml(payment.formaPago)}" MonedaP="${payment.currency}" TipoCambioP="${tipoCambio}" Monto="${money(montoCents)}"${optionalAttr('NumOperacion', payment.reference?.trim().slice(0, 100))}>${doctos.join('')}${impuestosP}
      </pago20:Pago>`;
  });

  const totals = [...buckets.entries()].map(
    ([key, bucket]) => [key, { base: cents(bucket.base), importe: cents(bucket.importe) }] as const,
  );
  return {
    xml: complementXml(input, bucketsAttrs(cents(amountMxn), new Map(totals)), pagos.join('')),
    amountMxn: cents(amountMxn) / 100,
  };
}

/** Impuestos de la parte pagada. El importe sale de su base para quedar dentro de la tolerancia del SAT. */
function documentTaxes(doc: PaidDocument, paidCents: number): TaxSlice[] {
  const totalCents = cents(doc.total);
  return doc.taxes.map((tax) => {
    const baseCents = Math.round((cents(tax.base) * paidCents) / totalCents);
    const importeCents = tax.tipoFactor === 'Exento' ? 0 : Math.round(baseCents * Number(tax.tasaOCuota));
    return { tax, baseCents, importeCents };
  });
}

function optionalAttr(name: string, value?: string | null): string {
  const text = value?.trim();
  return text ? ` ${name}="${escapeXml(text)}"` : '';
}

export function paymentComplementFecha(now = new Date()): string {
  return formatCfdiFecha(now, BUSINESS_TIME_ZONE).replace('T24:', 'T00:');
}

export function formaPagoFromSalesMethod(method: string | null | undefined): string | null {
  switch ((method ?? '').trim()) {
    case 'cash':
      return '01';
    case 'check':
      return '02';
    case 'transfer':
      return '03';
    case 'card':
      return '04';
    default:
      return null;
  }
}

export function taxesFromIncomeCfdi(cfdi: ParsedCfdi): {
  objetoImp: '01' | '02';
  taxes: PaymentComplementTax[];
} {
  const grouped = new Map<string, PaymentComplementTax>();
  let objeto: '01' | '02' = '01';

  for (const concepto of cfdi.conceptos) {
    if (concepto.objetoImp === '02') {
      objeto = '02';
    }
    for (const traslado of concepto.traslados) {
      const impuesto = traslado.impuesto === '003' ? '003' : traslado.impuesto === '002' ? '002' : '';
      if (!impuesto) {
        continue;
      }
      const exento = traslado.tipoFactor.toLowerCase() === 'exento';
      const tasa = exento ? '' : normalizeRate(traslado.tasaOCuota);
      const key = `${impuesto}|${exento ? 'Exento' : 'Tasa'}|${tasa}`;
      const current: PaymentComplementTax = grouped.get(key) ?? {
        impuesto,
        tipoFactor: exento ? 'Exento' : 'Tasa',
        tasaOCuota: tasa,
        base: 0,
        importe: 0,
      };
      current.base = (cents(current.base) + cents(traslado.base)) / 100;
      current.importe = (cents(current.importe) + cents(traslado.importe)) / 100;
      grouped.set(key, current);
    }
  }

  const taxes = [...grouped.values()];
  if (taxes.length === 0) {
    objeto = '01';
  }
  return { objetoImp: objeto, taxes };
}

/** Factura que cubre un pago (`DoctoRelacionado`), tal como viene en el XML. */
export interface PaymentComplementPdfDocument {
  uuid: string;
  serie: string;
  folio: string;
  moneda: string;
  equivalencia: string;
  /** Pesos por dólar cuando las monedas no son la misma. */
  tipoCambio: string;
  parcialidad: string;
  saldoAnterior: string;
  pagado: string;
  saldo: string;
}

export interface PaymentComplementPdfPayment {
  fecha: string;
  formaPago: string;
  moneda: string;
  tipoCambio: string;
  monto: string;
  operacion: string;
  documentos: PaymentComplementPdfDocument[];
}

export function readPaymentComplement(xml: string): PaymentComplementPdfPayment[] {
  const pagos = xml.match(/<(?:[\w.-]+:)?Pago\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?Pago>/gi) ?? [];
  return pagos.map((block) => {
    const open = /<(?:[\w.-]+:)?Pago\b[^>]*>/i.exec(block)?.[0] ?? '';
    const moneda = readAttr(open, 'MonedaP') || 'MXN';
    return {
      fecha: readAttr(open, 'FechaPago'),
      formaPago: readAttr(open, 'FormaDePagoP'),
      moneda,
      tipoCambio: readAttr(open, 'TipoCambioP') || '1',
      monto: readAttr(open, 'Monto'),
      operacion: readAttr(open, 'NumOperacion'),
      documentos: (block.match(/<(?:[\w.-]+:)?DoctoRelacionado\b[^>]*\/?>/gi) ?? []).map((docto) => {
        const equivalencia = readAttr(docto, 'EquivalenciaDR') || '1';
        const rate = Number(equivalencia);
        return {
          uuid: readAttr(docto, 'IdDocumento'),
          serie: readAttr(docto, 'Serie'),
          folio: readAttr(docto, 'Folio'),
          moneda: readAttr(docto, 'MonedaDR') || moneda,
          equivalencia,
          tipoCambio: rate > 0 && rate !== 1 ? (rate < 1 ? 1 / rate : rate).toFixed(4) : '1',
          parcialidad: readAttr(docto, 'NumParcialidad'),
          saldoAnterior: readAttr(docto, 'ImpSaldoAnt'),
          pagado: readAttr(docto, 'ImpPagado'),
          saldo: readAttr(docto, 'ImpSaldoInsoluto'),
        };
      }),
    };
  });
}

function allocatePayments(payments: PaymentComplementPayment[], invoiceCents: number): PaymentSlice[] {
  const usable = payments
    .map((payment, index) => ({ payment, index }))
    .filter((row) => cents(row.payment.amount) > 0)
    .sort((a, b) => {
      const byDate = a.payment.paymentDate.localeCompare(b.payment.paymentDate);
      return byDate || a.index - b.index;
    });

  let remaining = invoiceCents;
  const slices: PaymentSlice[] = [];
  for (const row of usable) {
    if (remaining <= 0) {
      break;
    }
    const paidCents = Math.min(cents(row.payment.amount), remaining);
    slices.push({
      ...row.payment,
      paidCents,
      saldoAntCents: remaining,
    });
    remaining -= paidCents;
  }

  if (remaining > 0) {
    throw new Error('Los pagos registrados no cubren el total de la factura.');
  }
  if (slices.length === 0) {
    throw new Error('No hay pagos registrados para armar el CEP.');
  }
  return slices;
}

function planTaxes(taxes: PaymentComplementTax[], slices: PaymentSlice[], invoiceCents: number): TaxSlice[][] {
  const allocated = taxes.map(() => ({ base: 0, importe: 0 }));
  return slices.map((slice, sliceIndex) => {
    const last = sliceIndex === slices.length - 1;
    return taxes.map((tax, taxIndex) => {
      const baseTotal = cents(tax.base);
      const importeTotal = cents(tax.importe);
      const baseCents = last
        ? baseTotal - allocated[taxIndex].base
        : Math.round((baseTotal * slice.paidCents) / invoiceCents);
      const importeCents = last
        ? importeTotal - allocated[taxIndex].importe
        : Math.round((importeTotal * slice.paidCents) / invoiceCents);
      allocated[taxIndex].base += baseCents;
      allocated[taxIndex].importe += importeCents;
      return { tax, baseCents, importeCents };
    });
  });
}

function pagoXml(input: PaymentComplementInput, slice: PaymentSlice, parcialidad: number, taxes: TaxSlice[]): string {
  const saldoIns = slice.saldoAntCents - slice.paidCents;
  const fechaPago = resolveFechaPago(slice.paymentDate, input.related.fecha, input.fecha);
  const reference = slice.reference?.trim();
  const operacion = reference ? ` NumOperacion="${escapeXml(reference.slice(0, 100))}"` : '';
  const serie = input.related.serie?.trim();
  const folio = input.related.folio?.trim();
  const serieAttr = serie ? ` Serie="${escapeXml(serie)}"` : '';
  const folioAttr = folio ? ` Folio="${escapeXml(folio)}"` : '';
  const impuestos = input.objetoImp === '02' ? impuestosXml(taxes) : '';

  return `
      <pago20:Pago FechaPago="${escapeXml(fechaPago)}" FormaDePagoP="${escapeXml(slice.formaPago)}" MonedaP="MXN" TipoCambioP="1" Monto="${money(slice.paidCents)}"${operacion}>
        <pago20:DoctoRelacionado IdDocumento="${escapeXml(input.related.uuid)}"${serieAttr}${folioAttr} MonedaDR="MXN" EquivalenciaDR="1" NumParcialidad="${parcialidad}" ImpSaldoAnt="${money(slice.saldoAntCents)}" ImpPagado="${money(slice.paidCents)}" ImpSaldoInsoluto="${money(saldoIns)}" ObjetoImpDR="${input.objetoImp}">${impuestos}
        </pago20:DoctoRelacionado>${input.objetoImp === '02' ? impuestosPXml(taxes) : ''}
      </pago20:Pago>`;
}

function impuestosXml(taxes: TaxSlice[]): string {
  const rows = taxes.map((row) => trasladoAttrs('DR', row)).join('');
  if (!rows) {
    return '';
  }
  return `
          <pago20:ImpuestosDR>
            <pago20:TrasladosDR>${rows}
            </pago20:TrasladosDR>
          </pago20:ImpuestosDR>`;
}

function impuestosPXml(taxes: TaxSlice[]): string {
  const rows = taxes.map((row) => trasladoAttrs('P', row)).join('');
  if (!rows) {
    return '';
  }
  return `
        <pago20:ImpuestosP>
          <pago20:TrasladosP>${rows}
          </pago20:TrasladosP>
        </pago20:ImpuestosP>`;
}

function trasladoAttrs(suffix: 'DR' | 'P', row: TaxSlice): string {
  const base = ` Base${suffix}="${money(row.baseCents)}" Impuesto${suffix}="${row.tax.impuesto}" TipoFactor${suffix}="${row.tax.tipoFactor}"`;
  if (row.tax.tipoFactor === 'Exento') {
    return `
              <pago20:Traslado${suffix}${base}/>`;
  }
  const tasa = ` TasaOCuota${suffix}="${normalizeRate(row.tax.tasaOCuota)}" Importe${suffix}="${money(row.importeCents)}"`;
  return `
              <pago20:Traslado${suffix}${base}${tasa}/>`;
}

function totalesAttrs(slices: PaymentSlice[], taxPlan: TaxSlice[][]): string {
  const monto = slices.reduce((sum, slice) => sum + slice.paidCents, 0);
  const buckets = new Map<string, { base: number; importe: number }>();
  for (const plan of taxPlan) {
    for (const row of plan) {
      if (row.tax.impuesto !== '002') {
        continue;
      }
      const key = row.tax.tipoFactor === 'Exento' ? 'Exento' : ivaBucket(row.tax.tasaOCuota);
      if (!key) {
        throw new Error('La factura tiene una tasa de IVA que el CEP no puede agrupar.');
      }
      const current = buckets.get(key) ?? { base: 0, importe: 0 };
      current.base += row.baseCents;
      current.importe += row.importeCents;
      buckets.set(key, current);
    }
  }

  return bucketsAttrs(monto, buckets);
}

function bucketsAttrs(monto: number, buckets: Map<string, { base: number; importe: number }>): string {
  const attrs = [`MontoTotalPagos="${money(monto)}"`];
  for (const rate of ['16', '8', '0']) {
    const bucket = buckets.get(rate);
    if (!bucket) {
      continue;
    }
    attrs.push(`TotalTrasladosBaseIVA${rate}="${money(bucket.base)}"`);
    attrs.push(`TotalTrasladosImpuestoIVA${rate}="${money(bucket.importe)}"`);
  }
  const exento = buckets.get('Exento');
  if (exento) {
    attrs.push(`TotalTrasladosBaseIVAExento="${money(exento.base)}"`);
  }
  return attrs.join(' ');
}

function ivaBucket(tasa: string): string | null {
  const rate = Number(tasa);
  if (Math.abs(rate - 0.16) < 0.000001) return '16';
  if (Math.abs(rate - 0.08) < 0.000001) return '8';
  if (Math.abs(rate) < 0.000001) return '0';
  return null;
}

export function resolveFechaPago(paymentDate: string, relatedFecha: string, comprobanteFecha: string): string {
  const raw = paymentDate.trim();
  const dateOnly = /^(\d{4}-\d{2}-\d{2})/.exec(raw);
  let fecha = dateOnly && raw.length <= 10 ? `${dateOnly[1]}T12:00:00` : raw.slice(0, 19);
  if (relatedFecha && fecha < relatedFecha) {
    fecha = relatedFecha;
  }
  if (comprobanteFecha && fecha > comprobanteFecha) {
    fecha = comprobanteFecha;
  }
  return fecha;
}

function normalizeRate(value: string): string {
  const rate = Number(value);
  return Number.isFinite(rate) ? rate.toFixed(6) : value;
}

function cents(value: number | string): number {
  return Math.round((Number(value) || 0) * 100);
}

function money(value: number): string {
  return (value / 100).toFixed(2);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function readAttr(tag: string, name: string): string {
  const match = new RegExp(`\\b${name}="([^"]*)"`, 'i').exec(tag);
  return match?.[1] ?? '';
}
