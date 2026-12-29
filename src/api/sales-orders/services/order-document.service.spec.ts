import { OrderDocumentService } from './order-document.service';

function setup(enabled: boolean, pending: string[], companies: Record<string, string> = {}) {
  const inserted: unknown[][] = [];
  const query = jest.fn(async (sql: string, params: any[]) => {
    if (sql.includes('GET_LOCK')) return [{ free: 1 }];
    if (sql.includes('folio_settings')) return Object.keys(companies).length ? [{ per_company: 1 }] : [];
    if (sql.includes('FROM fiscal_configurations')) return [{ id: 'vti', razon_social: 'Uno' }, { id: 'cvt', razon_social: 'Dos' }];
    if (sql.includes('SELECT so.id')) return pending.map((id) => ({ id, company_id: companies[id] ?? null }));
    if (sql.includes('next_number AS next')) return [{ next: 79317 }];
    if (sql.includes('MAX(number)')) return [{ last: null }];
    if (sql.includes('INSERT INTO order_documents')) inserted.push(...params[0]);
    return [];
  });
  const dataSource = { query, createQueryRunner: () => ({ query, release: jest.fn() }) };
  const settings = { get: async () => ({ billing_before_departure: enabled }) };
  return { service: new OrderDocumentService(dataSource as any, settings as any), inserted, query };
}

describe('OrderDocumentService.numberRemissions', () => {
  it('da folios RE seguidos y continúa el consecutivo', async () => {
    const { service, inserted, query } = setup(true, ['a', 'b']);
    expect(await service.numberRemissions('t', ['a', 'b', 'c'])).toBe(2);
    expect(inserted.map((row) => [row[3], row[4], row[5]])).toEqual([['a', 'RE', 79317], ['b', 'RE', 79318]]);
    expect(query).toHaveBeenCalledWith(expect.stringContaining('order_document_series'), ['t', 'RE', '', 79319]);
  });

  it('con folios por razón social cada una lleva su cuenta', async () => {
    const { service, inserted, query } = setup(true, ['a', 'b', 'c'], { a: 'vti', b: 'cvt', c: 'vti' });
    expect(await service.numberRemissions('t', ['a', 'b', 'c'])).toBe(3);
    expect(inserted.map((row) => [row[2], row[3], row[5]])).toEqual([['vti', 'a', 79317], ['vti', 'c', 79318], ['cvt', 'b', 79317]]);
    expect(query).toHaveBeenCalledWith(expect.stringContaining('order_document_series'), ['t', 'RE', 'vti', 79319]);
    expect(query).toHaveBeenCalledWith(expect.stringContaining('order_document_series'), ['t', 'RE', 'cvt', 79318]);
  });

  it('pide la razón social para cambiar el siguiente folio', async () => {
    const { service } = setup(true, [], { a: 'vti' });
    await expect(service.setNext('t', 'RE', 90000)).rejects.toThrow('razón social');
    await expect(service.setNext('t', 'RE', 90000, 'cvt')).resolves.toBeUndefined();
  });

  it('no numera sin la regla ni cuando no hay pendientes', async () => {
    expect(await setup(false, ['a']).service.numberRemissions('t', ['a'])).toBe(0);
    const none = setup(true, []);
    expect(await none.service.numberRemissions('t', ['a'])).toBe(0);
    expect(none.inserted).toEqual([]);
  });
});
