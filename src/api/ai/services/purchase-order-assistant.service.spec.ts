import { PurchaseOrderAssistantService } from './purchase-order-assistant.service';

const VENDOR = { id: 'v1', name: 'ROYAL PLYWOOD', company_name: null, legal_name: null, razon_social: null, rfc: '', tax_id: null, vendor_type: 'INTERNATIONAL' };
const MAPLE = { id: 'p1', name: 'MAPLE DURO 4/4 SELECT', sku: 'MAP44', external_sku: null };
const BIRCH = { id: 'p2', name: 'TRIPLAY BIRCH 3/4 4X8', sku: 'BIR34', external_sku: 'RP-3408' };

const answer = {
  reply: 'Listo',
  vendor_hint: 'Royal Plywood Co.',
  vendor_rfc: null,
  currency: 'USD',
  invoice_numbers: ['INV-100', 'inv 100'],
  pedimento_number: null,
  customs_date: '2026-13-45',
  customs_exchange_rate: 18.66709,
  delivery_date: '2027-01-08',
  notes: null,
  document_total: 5300,
  lines: [],
  expenses: [],
};
const line = { ref: '', code: null, search: null, quantity: 10, unit: 'pcs', unit_cost: 50, amount: 500, iva_percentage: 0, note: null };

function setup(extract: Record<string, unknown>, tables: { aliases?: unknown[]; orders?: unknown[]; decisions?: unknown[] } = {}) {
  const structured = jest.fn().mockResolvedValueOnce({ ...answer, ...extract }).mockResolvedValue({ decisions: tables.decisions ?? [] });
  const query = jest.fn(async (sql: string, params: unknown[] = []) => {
    if (/FROM vendors/.test(sql)) return [VENDOR];
    if (/FROM ai_order_aliases/.test(sql)) return tables.aliases ?? [];
    if (/product_vendor_costs c WHERE/.test(sql)) return [MAPLE, BIRCH];
    if (/FROM inv_s_purchase_order_batch/.test(sql)) return tables.orders ?? [];
    if (/FROM products WHERE tenant_id = \? AND is_active = 1 AND id IN/.test(sql)) return [MAPLE, BIRCH].filter((row) => (params[1] as string[]).includes(row.id));
    return [];
  });
  return { service: new PurchaseOrderAssistantService({ structured } as any, { query } as any), structured, query };
}
const input = { message: 'factura', history: [], draft: {}, vendor_id: null, billing_branch_id: null };

describe('Crear orden de compra con IA', () => {
  it('encuentra al proveedor y limpia los datos que no son válidos', async () => {
    const result = await setup({}).service.turn('t', input);
    expect(result.vendor.selected?.id).toBe('v1');
    expect(result.invoice_numbers).toHaveLength(1);
    expect(result.customs_date).toBeNull();
    expect(result.customs_exchange_rate).toBe(18.6671);
  });

  it('usa el nombre en español para buscar un producto de una factura en inglés', async () => {
    const { service } = setup({ lines: [{ ...line, ref: 'Hard Maple 4/4 Select & Better', search: 'maple duro 4/4 select' }] });
    const [found] = (await service.turn('t', input)).lines;
    expect(found).toMatchObject({ status: 'found', ref: 'Hard Maple 4/4 Select & Better', unit_cost: 50, product: { id: 'p1' } });
  });

  it('el código solo basta si el nombre también se parece', async () => {
    const same = setup({ lines: [{ ...line, ref: 'Birch 3/4 panel', code: 'RP-3408' }] });
    expect((await same.service.turn('t', input)).lines[0].product?.id).toBe('p2');
    const other = setup({ lines: [{ ...line, ref: 'Tornillo negro', code: 'RP-3408' }] });
    expect((await other.service.turn('t', input)).lines[0].status).toBe('ambiguous');
  });

  it('lo que no reconoce no muestra productos del proveedor que no tienen que ver', async () => {
    const { service } = setup({ lines: [{ ...line, ref: 'Pallet fee' }] });
    expect((await service.turn('t', input)).lines[0]).toMatchObject({ status: 'not_found', options: [] });
  });

  it('recuerda por proveedor, con el código del documento', async () => {
    const { service, query } = setup(
      { lines: [{ ...line, ref: 'Panel', code: 'A-1' }, { ...line, ref: 'Panel', code: 'A-2' }] },
      { aliases: [{ ref_key: 'a 1 panel', product_id: 'p2', customer_id: 'vendor:v1' }] },
    );
    const lines = (await service.turn('t', input)).lines;
    expect(lines[0]).toMatchObject({ source: 'learned', product: { id: 'p2' } });
    expect(lines[1].source).not.toBe('learned');
    expect(query.mock.calls.find(([sql]) => /ai_order_aliases/.test(sql))?.[1]?.[1]).toEqual(['vendor:v1']);
  });

  it('separa los gastos y solo cuenta en la factura los que la IA marcó', async () => {
    const { service } = setup({
      expenses: [
        { concept: 'Flete marítimo', amount: 4500, currency: 'USD', include_in_invoice: true },
        { concept: 'DTA', amount: 400.555, currency: 'MXN', include_in_invoice: false },
        { concept: '', amount: -5, currency: 'EUR' },
      ],
    });
    expect((await service.turn('t', input)).expenses).toEqual([
      { concept: 'Flete marítimo', amount: 4500, currency: 'USD', include_in_invoice: true },
      { concept: 'DTA', amount: 400.56, currency: 'MXN', include_in_invoice: false },
      { concept: 'Gasto', amount: null, currency: 'MXN', include_in_invoice: false },
    ]);
  });

  it('avisa si la factura ya está en otra orden, aunque esté escrita distinto', async () => {
    const { service } = setup({}, {
      orders: [
        { id: 'o1', folio: 'ODC-000050', vendor_invoice_number: null, vendor_invoice_numbers: '["INV 100"]' },
        { id: 'o2', folio: 'ODC-000051', vendor_invoice_number: 'INV-101', vendor_invoice_numbers: null },
      ],
    });
    expect((await service.review('t', 'v1', [], ['inv-100'])).duplicates).toEqual([{ id: 'o1', folio: 'ODC-000050', invoice: 'INV 100' }]);
  });

  it('manda el borrador actual para no perder lo que ya se corrigió', async () => {
    const { service, structured } = setup({});
    await service.turn('t', { ...input, draft: { customs_exchange_rate: 18.5, expenses: [{ concept: 'DTA', amount: 408, currency: 'MXN', include_in_invoice: false }] } });
    const sent = structured.mock.calls[0][1].content.at(-1).text as string;
    expect(sent).toContain('18.5');
    expect(sent).toContain('"DTA"');
  });
});
