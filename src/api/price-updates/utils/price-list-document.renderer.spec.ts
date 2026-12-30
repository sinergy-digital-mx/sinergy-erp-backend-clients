import type { PriceListDocument } from './price-list-layout.util';
import { documentToPdf, fitColumns } from './price-list-document.renderer';

const column = (title: string, width: number) => ({ title, width, align: 'left' as const, bold: false, number_format: null });
const cell = (text: string) => ({ text, value: null });
const doc = {
  title: 'Lista',
  header_lines: [],
  notes: [],
  orientation: 'portrait',
  show_logo: false,
  tables_per_row: 2,
  product_count: 1,
  omitted_count: 0,
  columns: [column('Clave', 5), column('Descripción', 60), column('Precio', 5)],
  groups: [{ title: null, rows: [[cell('10066PAQUETE'), cell('AZUCAR REFINADA'), cell('$1,250.00')]] }],
  style: {
    header_fill: '#000000', header_text: '#FFFFFF', group_fill: '#FFFFFF', group_text: '#000000',
    zebra: false, borders: 'all', font_size: 9,
  },
} as unknown as PriceListDocument;

describe('PDF con formato propio', () => {
  it('la clave y el precio caben en un renglón y se ocupa todo el ancho', () => {
    const { size, widths } = fitColumns(doc, 240);
    expect(size).toBe(9);
    expect(widths[0]).toBeGreaterThan(65);
    expect(widths[2]).toBeGreaterThan(44);
    expect(widths.reduce((sum, width) => sum + width, 0)).toBeCloseTo(240);
  });

  it('si no alcanza la hoja, baja la letra sin salirse', () => {
    const { size, widths } = fitColumns(doc, 140);
    expect(size).toBeLessThan(9);
    expect(size).toBeGreaterThanOrEqual(6);
    expect(widths.reduce((sum, width) => sum + width, 0)).toBeLessThanOrEqual(140.01);
  });

  it('en dos bloques cada encabezado es su propia celda', () => {
    const content = documentToPdf(doc, null, '').content as Array<{ table?: { body: unknown[][] } }>;
    const head = content[1].table!.body[0];
    expect(head).toHaveLength(7);
    expect(head[4]).toEqual(head[0]);
    expect(head[4]).not.toBe(head[0]);
  });
});
