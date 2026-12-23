import {
  buildPaymentComplementXml,
  buildPaymentsComplementXml,
  readPaymentComplement,
  resolveFechaPago,
  taxesFromIncomeCfdi,
} from './payment-cfdi.util';
import { ParsedCfdi } from './cfdi-xml.parser';

const base = {
  series: 'CP',
  folio: 'OSV-000019',
  fecha: '2026-10-09T14:00:00',
  lugarExpedicion: '22040',
  emisor: { rfc: 'VTI040608HP6', nombre: 'LA VERDULERIA', regimen: '601' },
  receptor: {
    rfc: 'XAXX010101000',
    nombre: 'PUBLICO EN GENERAL',
    regimen: '616',
    postalCode: '22040',
  },
  related: {
    uuid: '6C3C0C87-1111-2222-3333-444444444444',
    serie: 'A',
    folio: '19',
    moneda: 'MXN',
    total: 1160,
    fecha: '2026-08-07T10:00:00',
  },
  taxes: [
    {
      impuesto: '002' as const,
      tipoFactor: 'Tasa' as const,
      tasaOCuota: '0.160000',
      base: 1000,
      importe: 160,
    },
  ],
  objetoImp: '02' as const,
};

describe('buildPaymentComplementXml', () => {
  it('arma un CFDI tipo P que liquida la factura en dos pagos', () => {
    const built = buildPaymentComplementXml({
      ...base,
      payments: [
        { amount: 500, paymentDate: '2026-10-01', formaPago: '01' },
        { amount: 660, paymentDate: '2026-10-09', formaPago: '03', reference: 'SPEI-1' },
      ],
    });

    expect(built.amount).toBe(1160);
    expect(built.xml).toContain('TipoDeComprobante="P"');
    expect(built.xml).toContain('Moneda="XXX"');
    expect(built.xml).toContain('UsoCFDI="CP01"');
    expect(built.xml).toContain('xmlns:pago20="http://www.sat.gob.mx/Pagos20"');
    expect(built.xml).not.toContain('FormaPago=');
    expect(built.xml).not.toContain('MetodoPago=');
    expect(built.xml).toContain('MontoTotalPagos="1160.00"');
    expect(built.xml).toContain('TotalTrasladosBaseIVA16="1000.00"');
    expect(built.xml).toContain('TotalTrasladosImpuestoIVA16="160.00"');
    expect(built.xml).toContain('NumParcialidad="1"');
    expect(built.xml).toContain('ImpSaldoAnt="1160.00"');
    expect(built.xml).toContain('ImpPagado="500.00"');
    expect(built.xml).toContain('ImpSaldoInsoluto="660.00"');
    expect(built.xml).toContain('NumParcialidad="2"');
    expect(built.xml).toContain('ImpSaldoInsoluto="0.00"');
    expect(built.xml).toContain('NumOperacion="SPEI-1"');
    expect(built.xml).toContain('BaseDR="431.03"');
    expect(built.xml).toContain('BaseDR="568.97"');
  });

  it('rechaza un pago que no cubre la factura', () => {
    expect(() =>
      buildPaymentComplementXml({
        ...base,
        payments: [{ amount: 100, paymentDate: '2026-10-01', formaPago: '03' }],
      }),
    ).toThrow('no cubren el total');
  });
});

describe('resolveFechaPago', () => {
  it('no deja la fecha del pago después del comprobante ni antes de la factura', () => {
    expect(resolveFechaPago('2026-10-01', '2026-08-07T10:00:00', '2026-10-09T14:00:00')).toBe(
      '2026-10-01T12:00:00',
    );
    expect(resolveFechaPago('2026-07-01', '2026-08-07T10:00:00', '2026-10-09T14:00:00')).toBe(
      '2026-08-07T10:00:00',
    );
    expect(resolveFechaPago('2026-10-20', '2026-08-07T10:00:00', '2026-10-09T14:00:00')).toBe(
      '2026-10-09T14:00:00',
    );
  });
});

describe('taxesFromIncomeCfdi', () => {
  it('suma el IVA de los conceptos', () => {
    const parsed = {
      conceptos: [
        {
          objetoImp: '02',
          traslados: [
            { impuesto: '002', tipoFactor: 'Tasa', tasaOCuota: '0.160000', base: '500.00', importe: '80.00' },
          ],
        },
        {
          objetoImp: '02',
          traslados: [
            { impuesto: '002', tipoFactor: 'Tasa', tasaOCuota: '0.160000', base: '500.00', importe: '80.00' },
          ],
        },
      ],
    } as ParsedCfdi;
    expect(taxesFromIncomeCfdi(parsed)).toEqual({
      objetoImp: '02',
      taxes: [
        {
          impuesto: '002',
          tipoFactor: 'Tasa',
          tasaOCuota: '0.160000',
          base: 1000,
          importe: 160,
        },
      ],
    });
  });
});

describe('buildPaymentsComplementXml', () => {
  const { series, folio, fecha, lugarExpedicion, emisor, receptor } = base;
  const header = { series, folio, fecha, lugarExpedicion, emisor, receptor };
  const iva8 = (total: number) => [
    { impuesto: '002' as const, tipoFactor: 'Tasa' as const, tasaOCuota: '0.080000', base: total / 1.08, importe: total - total / 1.08 },
  ];
  const doc = (overrides: object) => ({
    uuid: 'AAAA', serie: 'MZN', folio: 'OSV-1', moneda: 'MXN' as const, total: 1080, fecha: '2026-10-01T10:00:00',
    parcialidad: 1, saldoAnterior: 1080, pagado: 1080, pagadoEnMonedaPago: 1080, taxes: iva8(1080), objetoImp: '02' as const,
    ...overrides,
  });

  it('un pago liquida una factura y abona a otra', () => {
    const { xml, amountMxn } = buildPaymentsComplementXml({
      ...header,
      payments: [{
        paymentDate: '2026-10-08', formaPago: '03', reference: 'SPEI-9', currency: 'MXN',
        documents: [doc({}), doc({ uuid: 'BBBB', folio: 'OSV-2', parcialidad: 2, saldoAnterior: 900, pagado: 540, pagadoEnMonedaPago: 540 })],
      }],
    });
    expect(amountMxn).toBe(1620);
    expect(xml.match(/<pago20:Pago /g)).toHaveLength(1);
    expect(xml).toContain('Monto="1620.00" NumOperacion="SPEI-9"');
    expect(xml).toContain('NumParcialidad="2" ImpSaldoAnt="900.00" ImpPagado="540.00" ImpSaldoInsoluto="360.00"');
    expect(xml).toContain('BaseP="1500.00"');
    expect(xml).toContain('MontoTotalPagos="1620.00" TotalTrasladosBaseIVA8="1500.00" TotalTrasladosImpuestoIVA8="120.00"');
    const [payment] = readPaymentComplement(xml);
    expect(payment).toMatchObject({ monto: '1620.00', formaPago: '03', operacion: 'SPEI-9' });
    expect(payment.documentos.map((row) => [row.folio, row.parcialidad, row.saldoAnterior, row.pagado, row.saldo])).toEqual([
      ['OSV-1', '1', '1080.00', '1080.00', '0.00'],
      ['OSV-2', '2', '900.00', '540.00', '360.00'],
    ]);
  });

  it('factura en dólares pagada en pesos lleva equivalencia', () => {
    const usd = doc({ moneda: 'USD', total: 100, saldoAnterior: 100, pagado: 50, pagadoEnMonedaPago: 955, taxes: iva8(100) });
    const { xml, amountMxn } = buildPaymentsComplementXml({
      ...header,
      payments: [{ paymentDate: '2026-10-08', formaPago: '01', currency: 'MXN', documents: [usd] }],
    });
    expect(amountMxn).toBe(955);
    expect(xml).toContain('MonedaP="MXN" TipoCambioP="1" Monto="955.00"');
    expect(xml).toContain('MonedaDR="USD" EquivalenciaDR="0.0523560209"');
    expect(readPaymentComplement(xml)[0].documentos[0].tipoCambio).toBe('19.1000');
    expect(xml).toMatch(/BaseP="884\.3\d{5}"/);
  });

  it('pago en dólares: totales en pesos con el tipo de cambio', () => {
    const usd = doc({ moneda: 'USD', total: 100, saldoAnterior: 100, pagado: 100, pagadoEnMonedaPago: 100, taxes: iva8(100) });
    const { xml, amountMxn } = buildPaymentsComplementXml({
      ...header,
      payments: [{ paymentDate: '2026-10-08', formaPago: '01', currency: 'USD', exchangeRate: 19.1, documents: [usd] }],
    });
    expect(amountMxn).toBe(1910);
    expect(xml).toContain('MonedaP="USD" TipoCambioP="19.1" Monto="100.00"');
    expect(xml).toContain('EquivalenciaDR="1"');
  });

  it('no deja pagar más que el saldo de la factura', () => {
    expect(() =>
      buildPaymentsComplementXml({
        ...header,
        payments: [{ paymentDate: '2026-10-08', formaPago: '01', currency: 'MXN', documents: [doc({ saldoAnterior: 10 })] }],
      }),
    ).toThrow('no cabe en su saldo');
  });
});
