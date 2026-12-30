import type { PriceListExportData } from '../services/price-list-export.service';
import { DEFAULT_LAYOUT, buildDocument, normalizeLayout, pairRows } from './price-list-layout.util';

const row = (product_id: string, code: string, name: string, category: string, uom: string, price: number) => ({
  product_id, code, name, category, uom, price, price_with_taxes: price * 1.08,
});
const data = {
  list: { name: 'Lista 2' },
  company: { name: 'Verdulería' },
  version: null,
  has_taxes: false,
  rows: [
    row('1', '001', 'Chile', 'VERDURA', 'Kilo', 20),
    row('1', '001', 'Chile', 'VERDURA', 'Caja', 180.5),
    row('2', '002', 'Ajo', 'VERDURA', 'Kilo', 90),
    row('3', '003', 'Mango', 'FRUTA', 'Pieza', 12),
  ],
} as unknown as PriceListExportData;
const context = { validity: 'Dec 29 26', today: 'Dec 29 26', customer: 'Hotel' };

describe('formato de lista', () => {
  it('lo que no se entiende toma el valor normal', () => {
    const layout = normalizeLayout({ columns: [{ field: 'costo' }], style: { header_fill: 'rojo', font_size: 99 }, products: 'listed' });
    expect(layout.columns).toEqual(DEFAULT_LAYOUT.columns);
    expect(layout.style.header_fill).toBe(DEFAULT_LAYOUT.style.header_fill);
    expect(layout.style.font_size).toBe(14);
    // Sin productos indicados la lista no puede quedar vacía.
    expect(layout.products).toBe('all');
  });

  it('el formato normal trae un renglón por unidad', () => {
    const doc = buildDocument(DEFAULT_LAYOUT, data, context);
    expect(doc.groups.map((group) => [group.title, group.rows.length])).toEqual([['VERDURA', 3], ['FRUTA', 1]]);
    expect(doc.groups[0].rows[0].map((cell) => cell.text)).toEqual(['001', 'Chile', 'Kilo', '$20.00']);
    expect(doc.title).toBe('Lista de precios · Lista 2');
  });

  it('pone cada unidad en su columna', () => {
    const layout = normalizeLayout({
      one_row_per_product: true,
      columns: [{ field: 'name' }, { field: 'price', unit: 'KG' }, { field: 'price', unit: 'cajas' }],
    });
    const doc = buildDocument(layout, data, context);
    expect(doc.groups[0].rows[0].map((cell) => cell.value)).toEqual([null, 20, 180.5]);
    expect(doc.groups[0].rows[1].map((cell) => cell.text)).toEqual(['Ajo', '$90.00', '']);
  });

  it('respeta orden, nombres y secciones del cliente, y dice cuántos deja fuera', () => {
    const layout = normalizeLayout({
      title: 'Para {cliente}',
      sort: 'custom',
      products: 'listed',
      items: [{ code: '003', name: 'Mango Ataulfo', group: 'Postres' }, { code: '002' }, { code: '999' }],
    });
    const doc = buildDocument(layout, data, context);
    expect(doc.title).toBe('Para Hotel');
    expect(doc.groups.map((group) => group.title)).toEqual(['Postres', 'VERDURA']);
    expect(doc.groups[0].rows[0][1].text).toBe('Mango Ataulfo');
    expect([doc.product_count, doc.omitted_count]).toEqual([2, 1]);
  });

  it('reparte los renglones en dos bloques', () => {
    expect(pairRows([1, 2, 3])).toEqual([[1, 3], [2, null]]);
  });
});
