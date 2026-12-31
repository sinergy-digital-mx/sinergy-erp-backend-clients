import { parseCfdiXmlForPdf } from '../../electronic-invoicing/utils/cfdi-xml.parser';
import { buildCreditNoteCfdi, creditableConcepts, creditNoteLine, matchReturned } from './credit-note-lines.util';

const concept = (attrs: string, taxes = '') =>
  `<cfdi:Concepto ClaveProdServ="50300000" ClaveUnidad="KGM" Unidad="KG" ${attrs}${
    taxes ? `><cfdi:Impuestos><cfdi:Traslados>${taxes}</cfdi:Traslados></cfdi:Impuestos></cfdi:Concepto>` : '/>'
  }`;
const tax = (impuesto: string, base: number, rate: number) =>
  `<cfdi:Traslado Base="${base.toFixed(2)}" Impuesto="${impuesto}" TipoFactor="Tasa" TasaOCuota="${rate.toFixed(6)}" Importe="${(base * rate).toFixed(2)}"/>`;

// Tomate sin impuesto, jugo con IVA, botana con IEPS e IVA y descuento.
const INVOICE = `<?xml version="1.0"?><cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" Version="4.0" LugarExpedicion="22000" TipoDeComprobante="I" FormaPago="99" MetodoPago="PPD" Moneda="MXN" SubTotal="700.00" Total="753.20">
<cfdi:Emisor Rfc="AAA010101AAA" Nombre="VERDURAS &amp; FRUTAS" RegimenFiscal="601"/><cfdi:Receptor Rfc="BBB010101BBB" Nombre="HOTEL" DomicilioFiscalReceptor="22000" RegimenFiscalReceptor="601" UsoCFDI="G03"/>
<cfdi:Conceptos>${concept('NoIdentificacion="OV-1" Cantidad="10" Descripcion="Tomate" ValorUnitario="30" Importe="300.00" ObjetoImp="01"')}${concept(
  'NoIdentificacion="OV-1" Cantidad="4" Descripcion="Jugo" ValorUnitario="50" Importe="200.00" ObjetoImp="02"',
  tax('002', 200, 0.08),
)}${concept(
  'NoIdentificacion="OV-2" Cantidad="2" Descripcion="Botana" ValorUnitario="100" Importe="200.00" Descuento="20.00" ObjetoImp="02"',
  tax('003', 180, 0.08) + tax('002', 180, 0.08),
)}</cfdi:Conceptos></cfdi:Comprobante>`;

const parsed = parseCfdiXmlForPdf(INVOICE);
const fresh = () => creditableConcepts(parsed, []);

describe('nota de crédito por producto', () => {
  it('lee cada producto aunque uno vaya sin impuestos', () => {
    expect(fresh().map((row) => [row.description, row.order_folio, row.quantity, row.net, row.remaining_tax])).toEqual([
      ['Tomate', 'OV-1', 10, 300, 0],
      ['Jugo', 'OV-1', 4, 200, 16],
      ['Botana', 'OV-2', 2, 180, 28.8],
    ]);
  });

  it('cada renglón lleva sus propios impuestos', () => {
    const [tomato, juice, snack] = fresh();
    expect(creditNoteLine(tomato, { concept: 0, quantity: 3 })).toMatchObject({ base: 90, tax: 0, total: 90 });
    expect(creditNoteLine(juice, { concept: 1, quantity: 1 })).toMatchObject({ base: 50, tax: 4, total: 54 });
    expect(creditNoteLine(snack, { concept: 2, quantity: 1 })).toMatchObject({ base: 90, tax: 14.4, total: 104.4 });
  });

  it('no acredita dos veces lo mismo', () => {
    const first = creditNoteLine(fresh()[0], { concept: 0, quantity: 8 });
    const [left] = creditableConcepts(parsed, [first]);
    expect(left.remaining_quantity).toBe(2);
    expect(() => creditNoteLine(left, { concept: 0, quantity: 3 })).toThrow('solo quedan 2 KG');
    expect(creditNoteLine(left, { concept: 0, quantity: 2 }).base).toBe(60);
  });

  it('corrige el precio y después devuelve al precio corregido', () => {
    const fixed = creditNoteLine(fresh()[1], { concept: 1, quantity: 4, unit_price: 45 });
    expect(fixed).toMatchObject({ base: 20, tax: 1.6, unit_price: 45 });
    const after = creditableConcepts(parsed, [fixed])[1];
    expect(creditNoteLine(after, { concept: 1, quantity: 4 }).base).toBe(180);
    expect(() => creditNoteLine(after, { concept: 1, quantity: 1, unit_price: 45 })).toThrow('menor a 45.00');
  });

  it('arma el CFDI con las tasas de la factura y sin forma de pago por definir', () => {
    const concepts = fresh();
    const lines = [
      creditNoteLine(concepts[0], { concept: 0, quantity: 1 }),
      creditNoteLine(concepts[1], { concept: 1, quantity: 1 }),
      creditNoteLine(concepts[2], { concept: 2, quantity: 1 }),
    ];
    const built = buildCreditNoteCfdi({ folio: 'OV-1-NC', currency: 'MXN', relatedUuid: 'U-1', parsed, concepts, lines });
    expect([built.subtotal, built.tax, built.total]).toEqual([170, 18.4, 188.4]);
    expect(built.xml).toContain('Nombre="VERDURAS &amp; FRUTAS"');
    expect(built.xml).toContain('FormaPago="15"');
    expect(built.xml).toContain('UsoCFDI="G02"');
    expect(built.xml).toContain('TipoRelacion="01"');
    const again = parseCfdiXmlForPdf(built.xml);
    expect(again.conceptos.map((row) => row.traslados.length)).toEqual([0, 1, 2]);
    expect(built.xml).toContain('<cfdi:Traslado Base="140.00" Impuesto="002" TipoFactor="Tasa" TasaOCuota="0.080000" Importe="11.20"/>');
  });

  it('encuentra en la factura lo que no recibió el cliente', () => {
    const product = (position: number, names: string[], unit_price: number, ordered: number, quantity: number) => ({
      position, names, unit_price, ordered, quantity,
    });
    const prices = parsed.conceptos.map((row) => Number(row.valorUnitario));
    expect(
      matchReturned(fresh(), prices, [
        product(0, ['TOMATE'], 30, 10, 2.5),
        product(1, ['Otro nombre'], 50, 4, 1),
        product(2, ['Botana'], 100, 2, 0),
      ]),
    ).toEqual({ lines: [{ concept: 0, quantity: 2.5 }, { concept: 1, quantity: 1 }], unmatched: 0 });
    expect(matchReturned(fresh(), prices, [product(0, ['Lechuga'], 9, 1, 1)])).toEqual({ lines: [], unmatched: 1 });
  });
});
