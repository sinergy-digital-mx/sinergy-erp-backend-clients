import { buildSaleUoms, rowSaleUoms } from './sale-uoms.util';

const units = [
  { id: 'kg', uom_catalog_id: 'c-kg', uom_name: 'Kilo', factor: '6.6667', is_base: false },
  { id: 'dz', uom_catalog_id: 'c-dz', uom_name: 'Docena', factor: '12', is_base: false },
  { id: 'mz', uom_catalog_id: 'c-mz', uom_name: 'Mazo', factor: '1', is_base: true },
];
const price = (product_uom_id: string, list_number: number, value: string) => ({
  product_uom_id, list_number, price: value, iva_percentage: '0.00', ieps_percentage: '0.00',
});
const prices = [price('mz', 2, '5.00'), price('dz', 5, '84.00'), price('kg', 10, '65.00')];

describe('unidades de venta', () => {
  const uoms = buildSaleUoms(units, prices);

  it('ofrece todas las unidades con la base primero', () => {
    expect(uoms.map((uom) => uom.uom_name)).toEqual(['Mazo', 'Kilo', 'Docena']);
  });

  it('no mezcla el precio por kilo con el del mazo (Rábano, Lista 10)', () => {
    expect(uoms[0].pricing_options.map((row) => row.list_number)).toEqual([2]);
    expect(uoms[1].pricing_options.map((row) => row.price)).toEqual(['65.00']);
    expect(uoms[1].suggested_unit_price).toBe('65.00');
  });

  it('una unidad sin precio queda en null, no hereda el de otra', () => {
    expect(buildSaleUoms(units, [prices[0]])[1].suggested_unit_price).toBeNull();
  });

  it('convierte la existencia y deja primero la unidad del lote', () => {
    const rows = rowSaleUoms({ product_uom_id: 'dz', total_available_quantity: '10', pricing_options: [prices[1]] }, uoms);
    expect(rows.map((uom) => [uom.uom_name, uom.available_quantity])).toEqual([['Docena', '10'], ['Mazo', '120'], ['Kilo', '18']]);
  });

  it('lo que se vende por medida solo sale en su unidad', () => {
    expect(rowSaleUoms({ product_uom_id: 'mz', sells_by_measure: true }, uoms)).toHaveLength(1);
  });

  it('sin unidad conocida no inventa opciones', () => {
    expect(rowSaleUoms({ product_uom_id: '' }, uoms)).toEqual([]);
  });
});
