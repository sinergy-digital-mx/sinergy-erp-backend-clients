import { matchVendor, vendorCoreName } from './vendor-match.util';

const vendors = [
  { id: '1', name: 'MADERAS FINAS LOS PINOS S DE R L DE CV', rfc: 'MFP121129G23' },
  { id: '2', name: 'SHANGHAI HARDWARE (OBT)', legal_name: 'SHANGHAI OBT HARDWARE CO., LTD', rfc: '', tax_id: '91310115072912906N' },
  { id: '3', name: 'ROYAL PLYWOOD', rfc: '' },
  { id: '4', name: 'MADERAS Y MATERIALES JR S.A. DE C.V.', rfc: '' },
  { id: '5', name: 'UNIVERSAL FOREST PRODUCTS', rfc: '' },
];

describe('Proveedor de la factura', () => {
  it('quita la terminación de sociedad sin dejar vacío el nombre', () => {
    expect(vendorCoreName('MADERAS Y MATERIALES JR S.A. DE C.V.')).toBe('maderas y materiales jr');
    expect(vendorCoreName('S.A.')).not.toBe('');
  });

  it('el RFC manda aunque el nombre venga distinto', () => {
    expect(matchVendor('Los Pinos Mexicali', 'MFP-121129-G23', vendors).selected?.id).toBe('1');
  });

  it('reconoce la razón social completa y el nombre corto', () => {
    expect(matchVendor('Shanghai OBT Hardware Co., Ltd.', null, vendors).selected?.id).toBe('2');
    expect(matchVendor('Royal Plywood Company, LLC', null, vendors).selected?.id).toBe('3');
  });

  it('no elige solo por una palabra común', () => {
    expect(matchVendor('Maderas del Norte', null, vendors).status).not.toBe('found');
  });

  it('un proveedor que no existe no se inventa', () => {
    expect(matchVendor('Herrajes Kober', null, vendors)).toEqual({ status: 'not_found', selected: null, options: [] });
  });
});
