import { ConflictException } from '@nestjs/common';
import { rfcsIn } from '../utils/invoice-owner.util';
import { canKeepInvoice, InvoiceOwnerService, OwnerMismatch } from './invoice-owner.service';

const xml = (issuer: string, receiver: string) =>
  Buffer.from(`<?xml version="1.0"?><cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" Version="4.0" Serie="A" Folio="7" Fecha="2026-12-05T10:00:00" SubTotal="100" Moneda="MXN" Total="116.00" TipoDeComprobante="I" MetodoPago="PUE">
<cfdi:Emisor Rfc="${issuer}" Nombre="EMISOR" RegimenFiscal="601"/><cfdi:Receptor Rfc="${receiver}" Nombre="RECEPTOR" DomicilioFiscalReceptor="22000" RegimenFiscalReceptor="601" UsoCFDI="G03"/>
<cfdi:Conceptos><cfdi:Concepto ClaveProdServ="01010101" Cantidad="1" ClaveUnidad="H87" Descripcion="X" ValorUnitario="100" Importe="100"/></cfdi:Conceptos>
<cfdi:Complemento><tfd:TimbreFiscalDigital xmlns:tfd="http://www.sat.gob.mx/TimbreFiscalDigital" Version="1.1" UUID="11111111-2222-4333-8444-555555555555" FechaTimbrado="2026-12-05T10:00:01" SelloCFD="a" SelloSAT="b" NoCertificadoSAT="1"/></cfdi:Complemento></cfdi:Comprobante>`);

const OWN = 'EMP010101AA1';
const JUAN = 'JUAN800101AA1';
const PEDRO = 'PEDR800101AA1';

const service = (party = JUAN) =>
  new InvoiceOwnerService({
    query: async (sql: string) => {
      if (sql.includes('LEFT JOIN fiscal_configurations')) {
        return [{ fiscal_id: 'f', fiscal_rfc: OWN, fiscal_name: 'Mi Empresa', party_rfc: party, party_name: 'Juan' }];
      }
      if (sql.startsWith('SELECT id, rfc, razon_social')) return [{ id: 'f', rfc: OWN, name: 'Mi Empresa' }];
      if (sql.includes('LIMIT 5')) return [{ id: 'o2', folio: 'OV-2', name: 'Pedro', total: '116.00', date: '2026-12-04' }];
      return [{ name: 'Pedro' }];
    },
  } as never);

async function mismatch(work: Promise<void>): Promise<OwnerMismatch | null> {
  try {
    await work;
    return null;
  } catch (error) {
    expect(error).toBeInstanceOf(ConflictException);
    return (error as ConflictException).getResponse() as OwnerMismatch;
  }
}

describe('de quién es la factura', () => {
  it('deja pasar la del cliente correcto y la de público en general', async () => {
    expect(await mismatch(service().assertSale('t', 'o', { xml: { buffer: xml(OWN, JUAN) } }))).toBeNull();
    expect(await mismatch(service().assertSale('t', 'o', { xml: { buffer: xml(OWN, 'XAXX010101000') } }))).toBeNull();
  });

  it('avisa si es de otro cliente y ofrece su orden', async () => {
    const found = await mismatch(service().assertSale('t', 'o', { xml: { buffer: xml(OWN, PEDRO) } }));
    expect(found).toMatchObject({ message: 'Esta factura es de Pedro, no de Juan', can_keep: true });
    expect(found!.suggestions[0]).toMatchObject({ order_id: 'o2', same_total: true });
    expect(canKeepInvoice(new ConflictException(found!))).toBe(true);
  });

  it('avisa si es de otro proveedor', async () => {
    const file = { buffer: xml(PEDRO, OWN), originalname: 'f.xml' };
    expect(await mismatch(service().assertPurchase('t', 'o', file, true))).toMatchObject({ kind: 'purchase', can_keep: true });
  });

  it('no deja poner una compra como venta ni al revés', async () => {
    const purchase = await mismatch(service().assertSale('t', 'o', { xml: { buffer: xml(PEDRO, OWN) } }));
    expect(purchase).toMatchObject({ message: 'Es una compra a EMISOR, no una venta', can_keep: false });
    const sale = await mismatch(service().assertPurchase('t', 'o', { buffer: xml(OWN, PEDRO), originalname: 'f.xml' }, true));
    expect(sale).toMatchObject({ message: 'Es una venta a RECEPTOR, no una compra', can_keep: false });
  });

  it('encuentra los RFC de un PDF sin confundirlos con otros textos', () => {
    expect(rfcsIn(`RFC: ${JUAN} UUID 11111111-2222 ${OWN},`)).toEqual([JUAN, OWN]);
    expect(rfcsIn('FOLIO ABC991399XYZ')).toEqual([]);
  });
});
