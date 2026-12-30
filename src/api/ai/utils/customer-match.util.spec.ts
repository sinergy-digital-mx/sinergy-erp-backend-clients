import { similarCustomers } from './customer-match.util';

describe('customer-match.util', () => {
  const rows = [
    { name: 'CABANAINMERMEX', company_name: 'GRUPO CABANA COMEDORES INSTITUCIONALES' },
    { name: 'Hotel Rosarito', lastname: null },
    { name: 'José', lastname: 'Hernández' },
  ];
  const names = (query: string) => similarCustomers(query, rows).map((row) => row.name);

  it('encuentra el nombre mal escrito dentro de otro más largo', () => {
    expect(names('INMERKMEK')).toEqual(['CABANAINMERMEX']);
  });

  it('acepta acentos, orden distinto y letras cambiadas', () => {
    expect(names('ernandes jose')).toEqual(['José']);
    expect(names('otel rosarito')).toEqual(['Hotel Rosarito']);
  });

  it('no propone nada si no se parece o es muy corto', () => {
    expect(names('ferreteria lopez')).toEqual([]);
    expect(names('ab')).toEqual([]);
  });
});
