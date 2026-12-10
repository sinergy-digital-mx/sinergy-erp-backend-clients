import { buildCartaPorteXml, CartaPorteXmlInput } from './carta-porte-xml.util';

const location = (rfc: string, distanceKm?: number) => ({
  rfc,
  nombre: 'Sucursal',
  address: { street: 'Calle 1', stateCode: 'BCN', postalCode: '22000' },
  distanceKm,
});

const input: CartaPorteXmlInput = {
  folio: 'DIC1126-VIE-1',
  fecha: '2026-12-11T08:00:00',
  shippingDate: '2026-12-11',
  totalDistanceKm: 9.3,
  emisor: { rfc: 'EKU9003173C9', nombre: 'EMISOR', regimen: '601', postalCode: '22000' },
  origin: location('EKU9003173C9'),
  destinations: [location('XAXX010101000', 9.3)],
  goods: [{ satClave: '11121600', description: 'Madera', quantity: 2, weightKg: 8 }],
  vehicle: {
    permSct: 'TPAF01',
    numPermisoSct: '123',
    configVehicular: 'C2',
    pesoBrutoVehicularTon: 3.5,
    placa: 'ABC1234',
    anio: '2020',
    aseguraRespCivil: 'Aseguradora',
    polizaRespCivil: 'POL-1',
  },
  operator: { rfc: 'XAXX010101000', licencia: 'LIC-1', nombre: 'Chofer' },
};

describe('buildCartaPorteXml', () => {
  it('manda SubTotal y Total sin decimales con moneda XXX (CFDI40107)', () => {
    const { xml } = buildCartaPorteXml(input);
    expect(xml).toContain('SubTotal="0" Moneda="XXX" Total="0"');
    expect(xml).not.toMatch(/SubTotal="0\.0/);
    expect(xml).not.toMatch(/Total="0\.0/);
  });
});
