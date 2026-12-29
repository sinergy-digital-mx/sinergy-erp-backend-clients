import { companyFolioCode, companyFolioScope, nextFolio, warehouseFolioScope } from './company-folio.util';

const VTI = { id: 'a', razon_social: 'Uno', prefix: 'VTI', rfc: 'VTI040608HP6' };
const CVT = { id: 'b', razon_social: 'Dos', prefix: null, rfc: 'CVT0608145X8' };

function db(perCompany: boolean, last: number | null = null) {
  const query = jest.fn(async (sql: string, _params?: unknown[]) => {
    if (sql.includes('folio_settings')) return perCompany ? [{ per_company: 1 }] : [];
    if (sql.includes('FROM fiscal_configurations')) return [VTI, CVT];
    if (sql.includes('FROM warehouses')) return [{ company_id: 'b' }];
    return [{ last }];
  });
  return { query };
}

describe('folios por razón social', () => {
  it('usa el prefijo, o las letras del RFC si no hay', () => {
    expect([VTI, CVT].map((company) => companyFolioCode(company, [VTI, CVT]))).toEqual(['VTI', 'CVT']);
  });

  it('dos razones sociales con el mismo prefijo no comparten consecutivo', () => {
    const twin = { ...CVT, prefix: 'vti' };
    expect(companyFolioCode(VTI, [VTI, twin])).toBe('VTIHP6');
    expect(companyFolioCode(twin, [VTI, twin])).toBe('VTI5X8');
  });

  it('el folio más largo cabe en 20 caracteres', () => {
    const code = companyFolioCode({ ...VTI, prefix: 'PREFIJOLARGO' }, [VTI]);
    expect(`OSV-${code}-000001`.length).toBeLessThanOrEqual(20);
  });

  it('apagada: sigue el consecutivo de la organización', async () => {
    const source = db(false, 146);
    const scope = await companyFolioScope(source, 't', 'a');
    expect(scope).toBeNull();
    expect(await nextFolio(source, 'inv_s_sales_orders', 't', 'OSV', scope)).toBe('OSV-000147');
    expect(source.query).toHaveBeenLastCalledWith(expect.any(String), ['t', 'OSV-%']);
  });

  it('encendida: cuenta solo los de esa razón social', async () => {
    const source = db(true);
    expect(await nextFolio(source, 'inv_s_sales_orders', 't', 'OSV', await companyFolioScope(source, 't', 'a'))).toBe('OSV-VTI-000001');
    expect(source.query).toHaveBeenLastCalledWith(expect.any(String), ['t', 'OSV-VTI-%']);
    expect(await nextFolio(source, 'inv_s_inventory_audits', 't', 'AUD', await warehouseFolioScope(source, 't', 'w'))).toBe('AUD-CVT-000001');
  });
});
